import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, ImageTask, ThinkingLevel, Type } from '@google/genai';
import type { RoomMember, RoomMessage, SharedPomodoroState, StudyRoomState } from './src/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const distDir = path.resolve(__dirname, 'dist');
const hasDistBuild = fs.existsSync(path.join(distDir, 'index.html'));
const isDev = process.env.NODE_ENV === 'development';
const isProd = !isDev && (process.env.NODE_ENV === 'production' || hasDistBuild);

// ---------------------------------------------------------------------------
// Gemini Server-Side Clients (Never expose GEMINI_API_KEY to browser)
// ---------------------------------------------------------------------------
function getDefaultAi() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured. Please attach a key in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

function getV1BetaAi(timeout = 120_000) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured. Please attach a key in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    apiVersion: 'v1beta',
    httpOptions: {
      apiVersion: 'v1beta',
      timeout,
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|PERMISSION_DENIED|not configured/i.test(raw)) {
    return {
      status: 403,
      message: 'API key missing or unauthorized. Check your Gemini API key in Settings > Secrets.',
    };
  }
  if (/RESOURCE_EXHAUSTED|429|quota|billing|paid/i.test(raw)) {
    return {
      status: 429,
      message:
        'This AI capability requires a billing-enabled (paid) Gemini API key or has reached quota. Select a paid key in Settings > Secrets to unlock it.',
    };
  }
  return { status: 500, message: raw || 'Upstream Gemini request failed.' };
}

// ---------------------------------------------------------------------------
// Real-Time Virtual Study Rooms (Server-Authoritative State + WebSockets)
// ---------------------------------------------------------------------------
interface InternalRoom {
  state: StudyRoomState;
  sockets: Map<WebSocket, string>; // ws -> memberId
}

const rooms = new Map<string, InternalRoom>();

function createDefaultTimer(preset: '25/5' | '50/10' = '25/5'): SharedPomodoroState {
  const durationSec = preset === '50/10' ? 50 * 60 : 25 * 60;
  return {
    preset,
    phase: 'focus',
    durationSec,
    remainingSec: durationSec,
    isRunning: false,
    updatedAt: Date.now(),
    completedSessions: 0,
  };
}

function ensureRoom(code: string, name: string, topic: string): InternalRoom {
  const normalized = code.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 16) || 'JEE-2027';
  const existing = rooms.get(normalized);
  if (existing) return existing;
  const room: InternalRoom = {
    state: {
      roomCode: normalized,
      name: name.trim().slice(0, 60) || `Room ${normalized}`,
      topic: topic.trim().slice(0, 90) || 'JEE Main & WBJEE Focused Study',
      createdAt: Date.now(),
      members: [],
      timer: createDefaultTimer('25/5'),
      messages: [],
    },
    sockets: new Map(),
  };
  rooms.set(normalized, room);
  return room;
}

// Open public study halls (real server rooms waiting for real connected peers — zero fake bots)
ensureRoom('JEE2027', 'JEE Main 2027 Sprint Hall', 'Daily 50/10 PYQ & NCERT Pomodoro sprints');
ensureRoom('WBJEE27', 'WBJEE Kolkata & Bengal Hall', 'Jadavpur & WBJEE Paper-I Maths + Paper-II PC');
ensureRoom('NIGHTPCM', 'Late-Night PCM Grind', 'Silent deep focus + hourly check-ins');

function getLiveTimerSnapshot(timer: SharedPomodoroState): SharedPomodoroState {
  if (!timer.isRunning) return timer;
  const elapsed = Math.floor((Date.now() - timer.updatedAt) / 1000);
  const remaining = Math.max(0, timer.remainingSec - elapsed);
  return { ...timer, remainingSec: remaining };
}

function serializeRoom(room: InternalRoom): StudyRoomState {
  const sortedMembers = [...room.state.members].sort(
    (a, b) => b.weeklyMinutes - a.weeklyMinutes || b.todayMinutes - a.todayMinutes
  );
  return {
    ...room.state,
    members: sortedMembers,
    timer: getLiveTimerSnapshot(room.state.timer),
  };
}

function broadcastRoom(room: InternalRoom, eventType: string) {
  const payload = JSON.stringify({
    type: eventType,
    room: serializeRoom(room),
  });
  for (const ws of room.sockets.keys()) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  }
}

// Server authoritative timer completion ticker (only advances running rooms)
setInterval(() => {
  const now = Date.now();
  for (const room of rooms.values()) {
    const t = room.state.timer;
    if (!t.isRunning) continue;
    const elapsed = Math.floor((now - t.updatedAt) / 1000);
    if (t.remainingSec - elapsed <= 0) {
      const nextPhase = t.phase === 'focus' ? 'break' : 'focus';
      const nextDuration =
        nextPhase === 'focus'
          ? t.preset === '50/10'
            ? 50 * 60
            : 25 * 60
          : t.preset === '50/10'
          ? 10 * 60
          : 5 * 60;
      room.state.timer = {
        ...t,
        phase: nextPhase,
        durationSec: nextDuration,
        remainingSec: nextDuration,
        isRunning: false,
        updatedAt: now,
        completedSessions: t.phase === 'focus' ? t.completedSessions + 1 : t.completedSessions,
      };
      broadcastRoom(room, 'timer:completed');
    }
  }
}, 1000);

// ---------------------------------------------------------------------------
// Express App & API Routes
// ---------------------------------------------------------------------------
async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '25mb' }));

  const healthHandler = (_req: express.Request, res: express.Response) => {
    res.json({
      ok: true,
      mode: isProd ? 'production' : 'development',
      time: new Date().toISOString(),
    });
  };
  app.get('/api/health', healthHandler);
  app.get('/healthz', healthHandler);

  // --- Virtual Study Rooms REST listing & creation ---
  app.get('/api/rooms', (_req, res) => {
    const list = Array.from(rooms.values()).map((r) => {
      const snap = serializeRoom(r);
      return {
        roomCode: snap.roomCode,
        name: snap.name,
        topic: snap.topic,
        onlineCount: snap.members.filter((m) => m.online).length,
        memberCount: snap.members.length,
        timerRunning: snap.timer.isRunning,
        timerPreset: snap.timer.preset,
      };
    });
    res.json({ rooms: list });
  });

  app.post('/api/rooms', (req, res) => {
    const { name, topic, roomCode } = req.body ?? {};
    const code =
      typeof roomCode === 'string' && roomCode.trim().length >= 3
        ? roomCode.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 12)
        : `JEE${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const room = ensureRoom(
      code,
      typeof name === 'string' && name.trim() ? name : `Study Squad ${code}`,
      typeof topic === 'string' && topic.trim() ? topic : 'JEE Main & WBJEE 2027 Preparation'
    );
    res.status(201).json({ room: serializeRoom(room) });
  });

  // --- 1. AI Study Assistant: Doubt Solver (Fast Lite / Standard Hydrogen / Deep Carbon High Thinking) ---
  app.post('/api/ai/doubt', async (req, res) => {
    try {
      const { subject, question, mode = 'standard', examTarget = 'JEE Main & WBJEE' } = req.body ?? {};
      if (!question || typeof question !== 'string' || !question.trim()) {
        return res.status(400).json({ error: 'Please type a Physics, Chemistry, or Maths doubt.' });
      }

      const ai = getDefaultAi();
      const systemInstruction = `You are an expert ${examTarget} mentor for Indian engineering-entrance aspirants (including West Bengal WBJEE students).
Subject: ${subject || 'PCM'}.
Explain concepts clearly with step-by-step intuition, key formulas, common trap warnings, and 1 quick practice check. Keep equations readable in clean plain text / standard mathematical notation.`;

      if (mode === 'fast') {
        const response = await ai.models.generateContent({
          model: 'gemini-3.5-flash-lite',
          contents: `Give a crisp, low-latency conceptual hint and key formula for this ${subject} doubt:\n\n${question.trim()}`,
          config: { systemInstruction },
        });
        return res.json({
          answer: response.text ?? '',
          modelUsed: 'gemini-3.5-flash-lite',
          mode: 'fast',
        });
      }

      if (mode === 'deep') {
        const response = await ai.models.generateContent({
          model: 'gemini-4-carbon',
          contents: `Provide a thorough, rigorous JEE Advanced / JEE Main / WBJEE conceptual derivation and edge-case analysis for this ${subject} doubt:\n\n${question.trim()}`,
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
          },
        });
        return res.json({
          answer: response.text ?? '',
          modelUsed: 'gemini-4-carbon',
          mode: 'deep',
        });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Explain this ${subject} doubt clearly with conceptual reasoning, formula breakdown, and exam tip:\n\n${question.trim()}`,
        config: { systemInstruction },
      });
      return res.json({
        answer: response.text ?? '',
        modelUsed: 'gemini-4-hydrogen',
        mode: 'standard',
      });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      return res.status(status).json({ error: message });
    }
  });

  // --- 2. Personalized Study Recommendations based on Weak Topics & Mock Scores ---
  app.post('/api/ai/recommendations', async (req, res) => {
    try {
      const { weakTopics = [], mockSummary = [], targetExam = 'both', dailyGoalHours = 7 } = req.body ?? {};
      const ai = getDefaultAi();

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Create a personalized 7-day JEE Main & WBJEE study recommendation plan based on this student data:
Target exam: ${targetExam}
Daily study goal: ${dailyGoalHours} hours
Weak topics: ${JSON.stringify(weakTopics)}
Recent mocks: ${JSON.stringify(mockSummary)}`,
        config: {
          systemInstruction:
            'You are a pragmatic JEE Main & WBJEE study coach. Give actionable, concrete chapter-level actions tailored to the weak topics provided.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              priorityActions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    subject: { type: Type.STRING },
                    topic: { type: Type.STRING },
                    action: { type: Type.STRING },
                    timeAllocation: { type: Type.STRING },
                  },
                },
              },
              examTip: { type: Type.STRING },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json({ recommendations: parsed, modelUsed: 'gemini-4-hydrogen' });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      return res.status(status).json({ error: message });
    }
  });

  // --- 3. Analyze Docs & Files (.pdf, .docx, .xlsx, .pptx) via gemini-4-hydrogen ---
  app.post('/api/ai/analyze-doc', async (req, res) => {
    try {
      const { fileName, mimeType, base64Data, prompt } = req.body ?? {};
      if (!base64Data || !mimeType) {
        return res.status(400).json({ error: 'Please upload a PDF, DOCX, XLSX, or PPTX study file.' });
      }
      const allowedMimes = new Set([
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'text/plain',
      ]);
      if (!allowedMimes.has(mimeType)) {
        return res.status(400).json({ error: `Unsupported file type: ${mimeType}. Upload PDF, DOCX, XLSX, or PPTX.` });
      }

      const ai = getDefaultAi();
      const userQuestion =
        typeof prompt === 'string' && prompt.trim()
          ? prompt.trim()
          : 'Summarize the key concepts, list high-yield formulas/facts for JEE Main & WBJEE, and extract 3 likely practice questions grounded strictly in this file.';

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            { inlineData: { mimeType, data: base64Data } },
            { text: `File: ${fileName || 'study-document'}\n\n${userQuestion}` },
          ],
        },
      });

      return res.json({
        analysis: response.text ?? '',
        modelUsed: 'gemini-4-hydrogen',
      });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      return res.status(status).json({ error: message });
    }
  });

  // --- 4. Sort, Score & Decide via Gemini Decision 1 (ai.decisions.create on v1beta) ---
  app.post('/api/ai/decision', async (req, res) => {
    try {
      const { textInput, context = 'doubt' } = req.body ?? {};
      if (!textInput || typeof textInput !== 'string' || !textInput.trim()) {
        return res.status(400).json({ error: 'Please enter a study note, topic, or question to score.' });
      }

      const decisionsAi = getV1BetaAi(60_000);
      const result = await decisionsAi.decisions.create({
        model: 'gemini-decision-1',
        input: [{ type: 'text', text: `Context: ${context}\nStudent entry: ${textInput.trim()}` }],
        questions: {
          high_yield_jee: {
            type: 'noul',
            instructions: 'Is this topic or question high-yield for JEE Main or WBJEE exam scoring?',
            criteria: {
              true_description: 'Frequently tested concept or core syllabus chapter with direct exam weightage.',
              false_description: 'Off-syllabus, administrative chatter, or very low exam weightage.',
            },
          },
          subject_route: {
            type: 'choice',
            instructions: 'Which subject or preparation bucket best fits this student entry?',
            criteria: {
              physics: 'Mechanics, Electromagnetism, Optics, Modern Physics, Thermodynamics.',
              chemistry: 'Physical, Organic, or Inorganic Chemistry and NCERT reactions.',
              maths: 'Calculus, Algebra, Coordinate Geometry, Vectors, 3D, Probability.',
              strategy: 'Time management, mock test planning, revision schedule, or wellness.',
            },
          },
          urgency_rubric: {
            type: 'score',
            instructions: 'How urgently should the student revise or act on this item before JEE Main 2027?',
            criteria: [
              'Low priority — already solid or optional enrichment',
              'Moderate priority — schedule in regular weekly revision',
              'High priority — drill PYQs within the next 3 days',
              'Critical bottleneck — fix concept immediately before next mock test',
            ],
          },
        },
      });

      if (!result.answers) {
        return res.status(400).json({ error: 'Decision evaluation was blocked or returned no answers.' });
      }

      return res.json({
        answers: result.answers,
        modelUsed: 'gemini-decision-1',
      });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      return res.status(status).json({ error: message });
    }
  });

  // --- 5. Editable Layered SVG Diagrams via Nano Banana 3 (v1beta ImageTask.SVG_LAYERING) ---
  app.post('/api/ai/diagram', async (req, res) => {
    try {
      const { prompt } = req.body ?? {};
      if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
        return res.status(400).json({ error: 'Please describe the Physics, Chemistry, or Maths diagram to create.' });
      }

      const imageBetaAi = getV1BetaAi(300_000);
      const response = await imageBetaAi.models.generateContent({
        model: 'gemini-nano-banana-3',
        contents: {
          parts: [
            {
              text: `Clean, labeled educational vector diagram for JEE/WBJEE revision with distinct semantic layers (background, geometry/axes, force/ray arrows, labels): ${prompt.trim()}`,
            },
          ],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          imageConfig: {
            aspectRatio: '16:9',
            task: ImageTask.SVG_LAYERING,
          },
        },
      });

      let svgContent: string | null = null;
      let previewDataUrl: string | null = null;

      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if (part.thought) continue;
        if (part.inlineData?.data) {
          const mime = part.inlineData.mimeType ?? '';
          if (mime === 'image/svg+xml') {
            svgContent = Buffer.from(part.inlineData.data, 'base64').toString('utf-8');
          } else if (mime.startsWith('image/')) {
            previewDataUrl = `data:${mime};base64,${part.inlineData.data}`;
          }
        }
      }

      if (!svgContent && !previewDataUrl) {
        return res.status(500).json({ error: 'No diagram output was returned by Nano Banana 3.' });
      }

      return res.json({
        svgContent,
        previewDataUrl,
        modelUsed: 'gemini-nano-banana-3',
      });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      return res.status(status).json({ error: message });
    }
  });

  // --- 6. Autonomous Deep Research Agent (deep-research-preview-04-2026 via Interactions API) ---
  app.post('/api/ai/research/start', async (req, res) => {
    try {
      const { query } = req.body ?? {};
      if (!query || typeof query !== 'string' || !query.trim()) {
        return res.status(400).json({ error: 'Please enter a JEE Main or WBJEE research topic.' });
      }

      const ai = getDefaultAi();
      const interaction = await ai.interactions.create({
        input: query.trim(),
        agent: 'deep-research-preview-04-2026',
        background: true,
        agent_config: {
          type: 'deep-research',
          thinking_summaries: 'auto',
        },
      });

      return res.json({ interactionId: interaction.id, status: interaction.status });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      return res.status(status).json({ error: message });
    }
  });

  app.get('/api/ai/research/:id', async (req, res) => {
    try {
      const ai = getDefaultAi();
      const interaction = await ai.interactions.get(req.params.id);

      let fullOutput = '';
      const progressSteps: Array<{ type: string; text: string }> = [];

      for (const step of interaction.steps ?? []) {
        if (step.type === 'thought') {
          const summaryText = Array.isArray(step.summary)
            ? step.summary
                .map((c) => ('text' in c && typeof c.text === 'string' ? c.text : ''))
                .join('')
            : '';
          if (summaryText) {
            progressSteps.push({ type: 'thought', text: summaryText });
          }
        } else if (step.type === 'google_search_call') {
          progressSteps.push({ type: 'search', text: 'Searching verified web sources...' });
        } else if (step.type === 'model_output') {
          for (const contentItem of step.content ?? []) {
            if (contentItem.type === 'text' && contentItem.text) {
              fullOutput += contentItem.text;
            }
          }
        }
      }

      return res.json({
        id: interaction.id,
        status: interaction.status,
        progressSteps,
        report: fullOutput,
      });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      return res.status(status).json({ error: message });
    }
  });

  // --- 7. Interactive Concept World via Genie 4 (Server-minted ephemeral token) ---
  app.post('/api/ai/genie/session', async (_req, res) => {
    try {
      const serverAi = getV1BetaAi(60_000);
      const interaction = await serverAi.interactions.create({
        model: 'models/genie-4',
        api_version: 'v1beta',
      });
      const tokenResp = await serverAi.interactions.authTokens.create(interaction.id, {
        api_version: 'v1beta',
      });
      return res.json({
        interactionId: interaction.id,
        authToken: tokenResp.auth_token,
      });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      return res.status(status).json({ error: message });
    }
  });

  // Return JSON 404 for unmatched /api/* routes instead of SPA HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // --- Frontend Serving (Vite dev middleware or static dist/) ---
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(
      express.static(distDir, {
        index: false,
        setHeaders: (res, filePath) => {
          const base = path.basename(filePath);
          if (base === 'sw.js' || base === 'manifest.webmanifest' || base === 'index.html') {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  // --- HTTP + WebSocket Server ---
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws/rooms' });

  // Cloud Run WebSocket keepalive ping (prevents 60s idle proxy disconnects)
  const wsPingInterval = setInterval(() => {
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.ping();
      }
    }
  }, 25_000);

  wss.on('connection', (ws) => {
    let activeRoom: InternalRoom | null = null;
    let activeMemberId: string | null = null;

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (!msg || typeof msg.type !== 'string') return;

        if (msg.type === 'room:join') {
          // Leave prior room if switching
          if (activeRoom && activeMemberId) {
            activeRoom.sockets.delete(ws);
            const old = activeRoom.state.members.find((m) => m.memberId === activeMemberId);
            if (old) old.online = false;
            broadcastRoom(activeRoom, 'room:state');
          }

          const code = String(msg.roomCode || 'JEE2027').toUpperCase();
          const room = ensureRoom(code, msg.roomName || `Room ${code}`, msg.topic || 'JEE & WBJEE Focus');
          const memberId = String(msg.memberId || `anon-${Date.now()}`);
          const handle = String(msg.handle || 'Aspirant').slice(0, 28);

          activeRoom = room;
          activeMemberId = memberId;
          room.sockets.set(ws, memberId);

          const existingIdx = room.state.members.findIndex((m) => m.memberId === memberId);
          const memberRecord: RoomMember = {
            memberId,
            handle,
            targetExam: String(msg.targetExam || 'JEE Main & WBJEE').slice(0, 24),
            todayMinutes: Math.max(0, Number(msg.todayMinutes) || 0),
            weeklyMinutes: Math.max(0, Number(msg.weeklyMinutes) || 0),
            streak: Math.max(0, Number(msg.streak) || 0),
            statusText: String(msg.statusText || 'Studying PCM').slice(0, 60),
            online: true,
            lastActiveAt: Date.now(),
          };
          if (existingIdx >= 0) {
            room.state.members[existingIdx] = memberRecord;
          } else {
            room.state.members.push(memberRecord);
          }

          broadcastRoom(room, 'room:state');
          return;
        }

        if (!activeRoom || !activeMemberId) return;

        if (msg.type === 'member:sync') {
          const m = activeRoom.state.members.find((x) => x.memberId === activeMemberId);
          if (m) {
            if (typeof msg.handle === 'string' && msg.handle.trim()) m.handle = msg.handle.trim().slice(0, 28);
            if (typeof msg.todayMinutes === 'number') m.todayMinutes = Math.max(0, msg.todayMinutes);
            if (typeof msg.weeklyMinutes === 'number') m.weeklyMinutes = Math.max(0, msg.weeklyMinutes);
            if (typeof msg.streak === 'number') m.streak = Math.max(0, msg.streak);
            if (typeof msg.statusText === 'string') m.statusText = msg.statusText.slice(0, 60);
            m.lastActiveAt = Date.now();
            broadcastRoom(activeRoom, 'leaderboard:updated');
          }
          return;
        }

        if (msg.type === 'timer:control') {
          const live = getLiveTimerSnapshot(activeRoom.state.timer);
          const now = Date.now();
          const actor = activeRoom.state.members.find((x) => x.memberId === activeMemberId)?.handle;

          if (msg.action === 'start') {
            activeRoom.state.timer = {
              ...live,
              isRunning: true,
              updatedAt: now,
              startedBy: actor,
            };
          } else if (msg.action === 'pause') {
            activeRoom.state.timer = {
              ...live,
              isRunning: false,
              updatedAt: now,
            };
          } else if (msg.action === 'reset') {
            const dur =
              live.phase === 'focus'
                ? live.preset === '50/10'
                  ? 50 * 60
                  : 25 * 60
                : live.preset === '50/10'
                ? 10 * 60
                : 5 * 60;
            activeRoom.state.timer = {
              ...live,
              durationSec: dur,
              remainingSec: dur,
              isRunning: false,
              updatedAt: now,
            };
          } else if (msg.action === 'preset' && (msg.preset === '25/5' || msg.preset === '50/10')) {
            activeRoom.state.timer = createDefaultTimer(msg.preset);
          } else if (msg.action === 'switch_phase') {
            const nextPhase = live.phase === 'focus' ? 'break' : 'focus';
            const dur =
              nextPhase === 'focus'
                ? live.preset === '50/10'
                  ? 50 * 60
                  : 25 * 60
                : live.preset === '50/10'
                ? 10 * 60
                : 5 * 60;
            activeRoom.state.timer = {
              ...live,
              phase: nextPhase,
              durationSec: dur,
              remainingSec: dur,
              isRunning: false,
              updatedAt: now,
            };
          }

          broadcastRoom(activeRoom, 'timer:state');
          return;
        }

        if (msg.type === 'room:chat' && typeof msg.text === 'string' && msg.text.trim()) {
          const actor = activeRoom.state.members.find((x) => x.memberId === activeMemberId)?.handle || 'Aspirant';
          const chatId = typeof msg.id === 'string' ? msg.id : `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          // Idempotent insert check
          if (!activeRoom.state.messages.some((m) => m.id === chatId)) {
            const entry: RoomMessage = {
              id: chatId,
              handle: actor,
              text: msg.text.trim().slice(0, 220),
              createdAt: Date.now(),
            };
            activeRoom.state.messages = [...activeRoom.state.messages.slice(-39), entry];
            broadcastRoom(activeRoom, 'room:state');
          }
        }
      } catch {
        // Ignore malformed socket frames
      }
    });

    ws.on('close', () => {
      if (activeRoom && activeMemberId) {
        activeRoom.sockets.delete(ws);
        const member = activeRoom.state.members.find((m) => m.memberId === activeMemberId);
        if (member) {
          member.online = false;
          member.lastActiveAt = Date.now();
        }
        broadcastRoom(activeRoom, 'room:state');
      }
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(
      `JEE Streak server running in ${isProd ? 'production' : 'development'} mode on http://0.0.0.0:${PORT}`
    );
  });

  // Graceful shutdown for Google Cloud Run container lifecycle
  const shutdown = () => {
    clearInterval(wsPingInterval);
    wss.close();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start JEE Streak server:', err);
  process.exit(1);
});
