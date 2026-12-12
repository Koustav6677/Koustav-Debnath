import React, { useEffect, useRef, useState } from 'react';
import DOMPurify from 'dompurify';
import { GoogleGenAI } from '@google/genai';
import {
  ArrowDown,
  ArrowUp,
  Bolt,
  Brain,
  CheckSquare,
  Download,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Layers,
  Loader2,
  Play,
  Search,
  Send,
  Sparkles,
  Square,
  Upload,
} from 'lucide-react';
import { AppState, Subject } from '../types';

type AITab = 'doubt' | 'docs' | 'decide' | 'diagram' | 'research' | 'world';

interface LayerItem {
  id: string;
  label: string;
  visible: boolean;
}

interface EditableTextItem {
  idx: number;
  text: string;
}

interface AIStudyAssistantPanelProps {
  state: AppState;
}

export const AIStudyAssistantPanel: React.FC<AIStudyAssistantPanelProps> = ({ state }) => {
  const [activeTab, setActiveTab] = useState<AITab>('doubt');

  // 1. Doubt Solver & Personalized Recommendations
  const [subject, setSubject] = useState<Subject>('Physics');
  const [mode, setMode] = useState<'fast' | 'standard' | 'deep'>('standard');
  const [doubtText, setDoubtText] = useState('');
  const [doubtLoading, setDoubtLoading] = useState(false);
  const [doubtAnswer, setDoubtAnswer] = useState<{ text: string; model: string } | null>(null);
  const [doubtError, setDoubtError] = useState<string | null>(null);

  const [planLoading, setPlanLoading] = useState(false);
  const [planResult, setPlanResult] = useState<{
    summary?: string;
    priorityActions?: Array<{ subject: string; topic: string; action: string; timeAllocation: string }>;
    examTip?: string;
  } | null>(null);
  const [planError, setPlanError] = useState<string | null>(null);

  // 2. Doc & File Analyzer
  const [docFile, setDocFile] = useState<{ name: string; mime: string; base64: string } | null>(null);
  const [docPrompt, setDocPrompt] = useState(
    'Summarize high-yield JEE Main & WBJEE formulas, key derivations, and 3 practice questions from this file.'
  );
  const [docLoading, setDocLoading] = useState(false);
  const [docResult, setDocResult] = useState<string | null>(null);
  const [docError, setDocError] = useState<string | null>(null);

  // 3. Decisions API Scorer
  const [decisionInput, setDecisionInput] = useState('');
  const [decisionLoading, setDecisionLoading] = useState(false);
  const [decisionResult, setDecisionResult] = useState<Record<string, any> | null>(null);
  const [decisionError, setDecisionError] = useState<string | null>(null);

  // 4. Nano Banana 3 Editable Layered SVG Studio
  const [diagramPrompt, setDiagramPrompt] = useState(
    'Free body diagram of a block sliding down an inclined plane at angle theta with normal force, gravity components mg sin theta, mg cos theta, and kinetic friction.'
  );
  const [diagramLoading, setDiagramLoading] = useState(false);
  const [diagramError, setDiagramError] = useState<string | null>(null);
  const [svgMarkup, setSvgMarkup] = useState<string | null>(null);
  const [svgPreviewUrl, setSvgPreviewUrl] = useState<string | null>(null);
  const [layers, setLayers] = useState<LayerItem[]>([]);
  const [svgTexts, setSvgTexts] = useState<EditableTextItem[]>([]);
  const [accentTint, setAccentTint] = useState('#2DD4BF');
  const svgContainerRef = useRef<HTMLDivElement>(null);

  // 5. Deep Research Agent
  const [researchQuery, setResearchQuery] = useState(
    'Compare JEE Main 2026 vs expected 2027 chapter weightage for Physics & Maths and Jadavpur University WBJEE CSE cutoff trends.'
  );
  const [researchLoading, setResearchLoading] = useState(false);
  const [researchSteps, setResearchSteps] = useState<Array<{ type: string; text: string }>>([]);
  const [researchReport, setResearchReport] = useState<string | null>(null);
  const [researchError, setResearchError] = useState<string | null>(null);
  const pollRef = useRef<number | null>(null);

  // 6. Genie 4 Interactive World
  const [worldPrompt, setWorldPrompt] = useState(
    'First-person view moving gently through a bright clean optical physics laboratory table with glass prisms refracting white light into a spectrum, lens mounts, and crisp physical contact sounds.'
  );
  const [steerInput, setSteerInput] = useState('');
  const [worldStatus, setWorldStatus] = useState<'idle' | 'connecting' | 'live'>('idle');
  const [worldError, setWorldError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const genieStopRef = useRef<(() => Promise<void>) | null>(null);
  const genieSendKeyRef = useRef<((action: 'key_down' | 'key_up', input: any) => void) | null>(null);
  const genieSteerRef = useRef<((text: string) => Promise<void>) | null>(null);

  // Cleanup polling & Genie WebRTC session on unmount (stops billing explicitly)
  useEffect(() => {
    return () => {
      if (pollRef.current) window.clearInterval(pollRef.current);
      if (genieStopRef.current) {
        void genieStopRef.current();
        genieStopRef.current = null;
      }
    };
  }, []);

  // Parse sanitized SVG layers & editable text nodes whenever svgMarkup mounts
  const parseSvgDom = (sanitized: string) => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(sanitized, 'image/svg+xml');
    const svgEl = doc.querySelector('svg');
    if (!svgEl) return;
    const groups = Array.from(svgEl.children).filter((el) => el.tagName.toLowerCase() === 'g');
    setLayers(
      groups.map((g, i) => ({
        id: g.getAttribute('id') || `layer-${i + 1}`,
        label: g.getAttribute('id') || g.getAttribute('data-name') || `Layer ${i + 1}`,
        visible: true,
      }))
    );
    const texts = Array.from(svgEl.querySelectorAll('text')).map((el, idx) => ({
      idx,
      text: el.textContent ?? '',
    }));
    setSvgTexts(texts);
  };

  const applySvgMutation = (mutator: (svgEl: SVGSVGElement) => void) => {
    if (!svgMarkup) return;
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgMarkup, 'image/svg+xml');
    const svgEl = doc.querySelector('svg');
    if (!svgEl) return;
    mutator(svgEl);
    const serializer = new XMLSerializer();
    const next = DOMPurify.sanitize(serializer.serializeToString(svgEl), {
      USE_PROFILES: { svg: true },
    });
    setSvgMarkup(next);
  };

  const toggleSvgLayer = (idx: number) => {
    setLayers((prev) =>
      prev.map((l, i) => (i === idx ? { ...l, visible: !l.visible } : l))
    );
    applySvgMutation((svgEl) => {
      const groups = Array.from(svgEl.children).filter((el) => el.tagName.toLowerCase() === 'g');
      const target = groups[idx] as SVGGElement | undefined;
      if (target) {
        const currentlyHidden = target.getAttribute('display') === 'none';
        target.setAttribute('display', currentlyHidden ? 'inline' : 'none');
      }
    });
  };

  const moveSvgLayer = (idx: number, dir: -1 | 1) => {
    const swap = idx + dir;
    if (swap < 0 || swap >= layers.length) return;
    setLayers((prev) => {
      const copy = [...prev];
      const [m] = copy.splice(idx, 1);
      copy.splice(swap, 0, m);
      return copy;
    });
    applySvgMutation((svgEl) => {
      const groups = Array.from(svgEl.children).filter((el) => el.tagName.toLowerCase() === 'g');
      const a = groups[idx];
      const b = groups[swap];
      if (a && b && a.parentNode) {
        if (dir === -1) a.parentNode.insertBefore(a, b);
        else a.parentNode.insertBefore(b, a);
      }
    });
  };

  const updateSvgTextNode = (textIdx: number, newVal: string) => {
    setSvgTexts((prev) => prev.map((t) => (t.idx === textIdx ? { ...t, text: newVal } : t)));
    applySvgMutation((svgEl) => {
      const node = svgEl.querySelectorAll('text')[textIdx];
      if (node) node.textContent = newVal;
    });
  };

  const recolorSvgAccent = (hex: string) => {
    setAccentTint(hex);
    applySvgMutation((svgEl) => {
      svgEl.querySelectorAll('path, line, polyline, arrow, circle').forEach((el, idx) => {
        if (idx % 2 === 0 && el.getAttribute('stroke') && el.getAttribute('stroke') !== 'none') {
          el.setAttribute('stroke', hex);
        }
      });
    });
  };

  const exportSvgFile = () => {
    if (!svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'jee-streak-diagram.svg';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Handlers
  const handleAskDoubt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doubtText.trim()) return;
    setDoubtLoading(true);
    setDoubtError(null);
    try {
      const res = await fetch('/api/ai/doubt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject,
          question: doubtText.trim(),
          mode,
          examTarget:
            state.profile.targetExam === 'wbjee'
              ? 'WBJEE'
              : state.profile.targetExam === 'jee_main'
              ? 'JEE Main'
              : 'JEE Main & WBJEE',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not answer doubt.');
      setDoubtAnswer({ text: data.answer, model: data.modelUsed });
    } catch (err) {
      setDoubtError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setDoubtLoading(false);
    }
  };

  const handleGenerateRecommendations = async () => {
    setPlanLoading(true);
    setPlanError(null);
    try {
      const activeWeak = state.weakTopics.filter((w) => !w.resolved);
      const res = await fetch('/api/ai/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          weakTopics: activeWeak.map((w) => ({
            subject: w.subject,
            topic: w.topic,
            reviseOn: w.reviseOn,
            notes: w.notes,
          })),
          mockSummary: state.mockTests.slice(-3).map((m) => ({
            name: m.name,
            examType: m.examType,
            physics: m.physics,
            chemistry: m.chemistry,
            maths: m.maths,
            total: m.total,
            maxMarks: m.maxMarks,
            mistakes: m.mistakesNote,
          })),
          targetExam: state.profile.targetExam,
          dailyGoalHours: state.profile.dailyStudyGoalHours,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate study plan.');
      setPlanResult(data.recommendations);
    } catch (err) {
      setPlanError(err instanceof Error ? err.message : 'Recommendation request failed.');
    } finally {
      setPlanLoading(false);
    }
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      setDocError('Please choose a file under 15 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      setDocFile({
        name: file.name,
        mime: file.type || 'application/pdf',
        base64,
      });
      setDocError(null);
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyzeDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docFile) {
      setDocError('Upload a .pdf, .docx, .xlsx, or .pptx study file first.');
      return;
    }
    setDocLoading(true);
    setDocError(null);
    try {
      const res = await fetch('/api/ai/analyze-doc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: docFile.name,
          mimeType: docFile.mime,
          base64Data: docFile.base64,
          prompt: docPrompt,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to analyze file.');
      setDocResult(data.analysis);
    } catch (err) {
      setDocError(err instanceof Error ? err.message : 'Analysis failed.');
    } finally {
      setDocLoading(false);
    }
  };

  const handleScoreDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!decisionInput.trim()) return;
    setDecisionLoading(true);
    setDecisionError(null);
    try {
      const res = await fetch('/api/ai/decision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ textInput: decisionInput.trim(), context: 'jee-weak-topic' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Scoring failed.');
      setDecisionResult(data.answers);
    } catch (err) {
      setDecisionError(err instanceof Error ? err.message : 'Decision request failed.');
    } finally {
      setDecisionLoading(false);
    }
  };

  const handleGenerateDiagram = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!diagramPrompt.trim()) return;
    setDiagramLoading(true);
    setDiagramError(null);
    try {
      const res = await fetch('/api/ai/diagram', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: diagramPrompt.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Diagram generation failed.');
      if (data.svgContent) {
        const clean = DOMPurify.sanitize(data.svgContent, { USE_PROFILES: { svg: true } });
        setSvgMarkup(clean);
        parseSvgDom(clean);
      }
      setSvgPreviewUrl(data.previewDataUrl ?? null);
    } catch (err) {
      setDiagramError(err instanceof Error ? err.message : 'Diagram failed.');
    } finally {
      setDiagramLoading(false);
    }
  };

  const handleStartResearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!researchQuery.trim()) return;
    if (pollRef.current) window.clearInterval(pollRef.current);
    setResearchLoading(true);
    setResearchError(null);
    setResearchSteps([]);
    setResearchReport(null);

    try {
      const res = await fetch('/api/ai/research/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: researchQuery.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not start deep research.');

      const id = data.interactionId;
      pollRef.current = window.setInterval(async () => {
        try {
          const poll = await fetch(`/api/ai/research/${encodeURIComponent(id)}`);
          const stateData = await poll.json();
          if (!poll.ok) throw new Error(stateData.error || 'Polling failed.');
          setResearchSteps(stateData.progressSteps ?? []);
          if (stateData.report) setResearchReport(stateData.report);
          if (stateData.status === 'completed' || stateData.status === 'failed') {
            if (pollRef.current) window.clearInterval(pollRef.current);
            setResearchLoading(false);
            if (stateData.status === 'failed') {
              setResearchError('Deep research ended without completing.');
            }
          }
        } catch (pollErr) {
          if (pollRef.current) window.clearInterval(pollRef.current);
          setResearchLoading(false);
          setResearchError(pollErr instanceof Error ? pollErr.message : 'Research polling error.');
        }
      }, 5000);
    } catch (err) {
      setResearchLoading(false);
      setResearchError(err instanceof Error ? err.message : 'Research failed to start.');
    }
  };

  const handleStartGenieWorld = async () => {
    if (!videoRef.current) return;
    setWorldError(null);
    setWorldStatus('connecting');
    try {
      const res = await fetch('/api/ai/genie/session', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not initialize Genie 4 world session.');

      const clientAi = new GoogleGenAI({
        apiKey: data.authToken,
        apiVersion: 'v1beta',
      });
      const session = await clientAi.interactions.connect(data.interactionId, {
        transport: 'webrtc',
      });
      session.transport.setVideoElement(videoRef.current);

      const ended = (async () => {
        try {
          for await (const event of session.receive()) {
            if (event.event_type === 'error') {
              setWorldError(event.error?.message ?? 'Genie 4 session error.');
            } else if (event.event_type === 'interaction.completed') {
              setWorldStatus('idle');
            }
          }
        } catch (err) {
          setWorldError(err instanceof Error ? err.message : String(err));
          setWorldStatus('idle');
        }
      })();

      await session.send({
        event_type: 'world_setup',
        world_prompt: { text: worldPrompt },
      });

      genieSendKeyRef.current = (action, input) => {
        void session.send({ event_type: 'user_action', action, input });
      };

      let cooldownUntil = 0;
      genieSteerRef.current = async (text: string) => {
        if (Date.now() < cooldownUntil) return;
        cooldownUntil = Date.now() + 2000;
        for (let i = 0; i < 10; i++) {
          await session.send(text);
          await new Promise((r) => setTimeout(r, 150));
        }
      };

      genieStopRef.current = async () => {
        try {
          await session.complete();
          await ended;
        } catch {
          session.detach();
        } finally {
          genieSendKeyRef.current = null;
          genieSteerRef.current = null;
          setWorldStatus('idle');
        }
      };

      setWorldStatus('live');
    } catch (err) {
      setWorldStatus('idle');
      setWorldError(err instanceof Error ? err.message : 'Failed to start interactive world.');
    }
  };

  const handleStopGenieWorld = async () => {
    if (genieStopRef.current) {
      await genieStopRef.current();
      genieStopRef.current = null;
    }
  };

  // Keyboard listener when Genie world is live
  useEffect(() => {
    if (worldStatus !== 'live') return;
    const keyMap: Record<string, string> = {
      w: 'key_w',
      a: 'key_a',
      s: 'key_s',
      d: 'key_d',
      ArrowUp: 'arrow_up',
      ArrowDown: 'arrow_down',
      ArrowLeft: 'arrow_left',
      ArrowRight: 'arrow_right',
    };
    const onDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const mapped = keyMap[e.key];
      if (mapped && genieSendKeyRef.current) genieSendKeyRef.current('key_down', mapped);
    };
    const onUp = (e: KeyboardEvent) => {
      const mapped = keyMap[e.key];
      if (mapped && genieSendKeyRef.current) genieSendKeyRef.current('key_up', mapped);
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [worldStatus]);

  return (
    <div className="space-y-5">
      {/* Sub-tool navigation */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-slate-100/80 p-1.5 dark:border-slate-800 dark:bg-[#0B1020]">
        {[
          { id: 'doubt' as const, label: 'Doubt Solver & Coach', icon: Brain },
          { id: 'docs' as const, label: 'Analyze Notes / PDF', icon: FileText },
          { id: 'decide' as const, label: 'Topic Scorer', icon: CheckSquare },
          { id: 'diagram' as const, label: 'Editable Diagrams', icon: Layers },
          { id: 'research' as const, label: 'Deep Research', icon: Search },
          { id: 'world' as const, label: 'Concept World', icon: Globe },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'bg-indigo-600 text-white shadow-xs dark:bg-teal-400 dark:text-slate-950'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Doubt Solver (Fast Lite / Standard / High Thinking Carbon) + Weak-Topic Coach */}
      {activeTab === 'doubt' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930] lg:col-span-7">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Ask a Physics, Chemistry, or Maths Doubt
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Choose Fast Hint for instant clarity, Conceptual for JEE/WBJEE walkthroughs, or Deep Thinking for complex derivations.
            </p>

            <form onSubmit={handleAskDoubt} className="mt-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1.5">
                  {(['Physics', 'Chemistry', 'Maths'] as Subject[]).map((sub) => (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => setSubject(sub)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        subject === sub
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-700 dark:bg-[#0B1020] dark:text-slate-300'
                      }`}
                    >
                      {sub}
                    </button>
                  ))}
                </div>

                <div className="flex gap-1.5">
                  {[
                    { id: 'fast' as const, label: 'Fast Hint', icon: Bolt },
                    { id: 'standard' as const, label: 'Conceptual', icon: Sparkles },
                    { id: 'deep' as const, label: 'High Thinking', icon: Brain },
                  ].map((m) => {
                    const Icon = m.icon;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMode(m.id)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                          mode === m.id
                            ? 'border-teal-400 bg-teal-50 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300'
                            : 'border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-400'
                        }`}
                      >
                        <Icon className="h-3 w-3" />
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <textarea
                rows={4}
                value={doubtText}
                onChange={(e) => setDoubtText(e.target.value)}
                placeholder="e.g., Why does static friction point up the incline for a rolling sphere accelerating downhill, and how do I find the minimum coefficient of friction?"
                className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
              />

              <button
                type="submit"
                disabled={doubtLoading || !doubtText.trim()}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                {doubtLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Explain Concept
              </button>
            </form>

            {doubtError && (
              <div className="mt-4 rounded-xl border border-rose-400/40 bg-rose-50 p-3 text-xs text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
                {doubtError}
              </div>
            )}

            {doubtAnswer && (
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0B1020]">
                <div className="text-[11px] font-semibold text-indigo-600 dark:text-teal-300">
                  Conceptual Explanation · {doubtAnswer.model}
                </div>
                <div className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                  {doubtAnswer.text}
                </div>
              </div>
            )}
          </section>

          {/* Personalized Weak-Topic Study Recommendations */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930] lg:col-span-5">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Personalized Weak-Topic Plan
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Uses your {state.weakTopics.filter((w) => !w.resolved).length} active weak topics and{' '}
              {state.mockTests.length} logged mock tests to build a tailored 7-day fix plan.
            </p>

            <button
              type="button"
              onClick={handleGenerateRecommendations}
              disabled={planLoading}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-teal-400 disabled:opacity-50"
            >
              {planLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Generate Personalized Plan
            </button>

            {planError && (
              <p className="mt-3 rounded-xl bg-rose-50 p-3 text-xs text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
                {planError}
              </p>
            )}

            {planResult && (
              <div className="mt-4 space-y-3">
                {planResult.summary && (
                  <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    {planResult.summary}
                  </p>
                )}
                {planResult.priorityActions?.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-[#0B1020]"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-indigo-600 dark:text-teal-300">
                        {item.subject} · {item.topic}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500">
                        {item.timeAllocation}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{item.action}</p>
                  </div>
                ))}
                {planResult.examTip && (
                  <p className="text-xs font-medium text-amber-600 dark:text-amber-300">
                    Tip: {planResult.examTip}
                  </p>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: Analyze Docs & Files (.pdf, .docx, .xlsx, .pptx) */}
      {activeTab === 'docs' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930]">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Analyze Study Notes, NCERT PDFs &amp; Mock Sheets
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Upload a PDF (.pdf), Word (.docx), Excel (.xlsx), or PowerPoint (.pptx) file to extract formulas, summaries, and grounded answers.
          </p>

          <form onSubmit={handleAnalyzeDoc} className="mt-4 space-y-4">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 p-6 text-center hover:border-indigo-400 dark:border-slate-700">
              <Upload className="h-6 w-6 text-indigo-500" />
              <span className="mt-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                {docFile ? docFile.name : 'Choose PDF, DOCX, XLSX, or PPTX file'}
              </span>
              <span className="mt-0.5 text-xs text-slate-500">Max 15 MB · Grounded analysis</span>
              <input
                type="file"
                accept=".pdf,.docx,.xlsx,.pptx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.openxmlformats-officedocument.presentationml.presentation"
                onChange={handleFilePick}
                className="hidden"
              />
            </label>

            <input
              type="text"
              value={docPrompt}
              onChange={(e) => setDocPrompt(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
            />

            <button
              type="submit"
              disabled={docLoading || !docFile}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              {docLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
              Analyze File
            </button>
          </form>

          {docError && (
            <p className="mt-3 rounded-xl bg-rose-50 p-3 text-xs text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
              {docError}
            </p>
          )}
          {docResult && (
            <div className="mt-4 whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-[#0B1020] dark:text-slate-200">
              {docResult}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: Sort, Score & Decide (Gemini Decision 1) */}
      {activeTab === 'decide' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930]">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Instant JEE Priority &amp; Weightage Triage
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Calibrated yes/no exam-yield check, subject categorization, and 4-level revision urgency rubric.
          </p>

          <form onSubmit={handleScoreDecision} className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={decisionInput}
              onChange={(e) => setDecisionInput(e.target.value)}
              placeholder="e.g., I keep losing negative marks on Rotational Motion rolling friction & torque questions"
              className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
            />
            <button
              type="submit"
              disabled={decisionLoading || !decisionInput.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 whitespace-nowrap"
            >
              {decisionLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckSquare className="h-4 w-4" />}
              Score Topic
            </button>
          </form>

          {decisionError && (
            <p className="mt-3 rounded-xl bg-rose-50 p-3 text-xs text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
              {decisionError}
            </p>
          )}

          {decisionResult && (
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {decisionResult.high_yield_jee && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0B1020]">
                  <div className="text-xs text-slate-500">High-Yield Exam Topic?</div>
                  <div className="mt-1 font-mono text-xl font-bold text-teal-600 dark:text-teal-300">
                    {Math.round(decisionResult.high_yield_jee.noul * 100)}% Yes
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Confidence: {Math.round(decisionResult.high_yield_jee.confidence * 100)}%
                  </div>
                </div>
              )}
              {decisionResult.subject_route && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0B1020]">
                  <div className="text-xs text-slate-500">Auto-Routed Bucket</div>
                  <div className="mt-1 font-display text-xl font-bold capitalize text-indigo-600 dark:text-indigo-300">
                    {decisionResult.subject_route.choice}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Confidence: {Math.round(decisionResult.subject_route.confidence * 100)}%
                  </div>
                </div>
              )}
              {decisionResult.urgency_rubric && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0B1020]">
                  <div className="text-xs text-slate-500">Revision Urgency (0–3)</div>
                  <div className="mt-1 font-mono text-xl font-bold text-amber-600 dark:text-amber-300">
                    {Number(decisionResult.urgency_rubric.score).toFixed(2)} / 3.00
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Confidence: {Math.round(decisionResult.urgency_rubric.confidence * 100)}%
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: Editable Layered SVG Diagrams (Nano Banana 3) */}
      {activeTab === 'diagram' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Editable Layered Concept Diagrams
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Generate layered SVG physics/chemistry schematics — toggle &amp; reorder layers, edit labels live, restyle colors, and export .svg.
              </p>
            </div>
            {svgMarkup && (
              <button
                type="button"
                onClick={exportSvgFile}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500 px-3.5 py-2 text-xs font-semibold text-slate-950"
              >
                <Download className="h-3.5 w-3.5" />
                Export .SVG
              </button>
            )}
          </div>

          <form onSubmit={handleGenerateDiagram} className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={diagramPrompt}
              onChange={(e) => setDiagramPrompt(e.target.value)}
              className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
            />
            <button
              type="submit"
              disabled={diagramLoading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 whitespace-nowrap"
            >
              {diagramLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Layers className="h-4 w-4" />}
              Generate SVG Layers
            </button>
          </form>

          {diagramError && (
            <p className="mt-3 rounded-xl bg-rose-50 p-3 text-xs text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
              {diagramError}
            </p>
          )}

          {(svgMarkup || svgPreviewUrl) && (
            <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0B1020] lg:col-span-8">
                {svgMarkup ? (
                  <div
                    ref={svgContainerRef}
                    className="w-full overflow-hidden [&>svg]:h-auto [&>svg]:w-full"
                    dangerouslySetInnerHTML={{ __html: svgMarkup }}
                  />
                ) : (
                  svgPreviewUrl && (
                    <img
                      src={svgPreviewUrl}
                      alt="Generated educational diagram"
                      className="w-full rounded-lg"
                    />
                  )
                )}
              </div>

              {svgMarkup && (
                <div className="space-y-4 lg:col-span-4">
                  <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      Accent Stroke Recolor
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      {['#2DD4BF', '#6366F1', '#F59E0B', '#EC4899', '#10B981'].map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => recolorSvgAccent(hex)}
                          aria-label={`Set stroke color ${hex}`}
                          className={`h-6 w-6 rounded-full ${accentTint === hex ? 'ring-2 ring-white' : ''}`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>

                  {layers.length > 0 && (
                    <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        SVG Layers ({layers.length})
                      </p>
                      <div className="mt-2 space-y-1.5">
                        {layers.map((layer, idx) => (
                          <div
                            key={layer.id + idx}
                            className="flex items-center justify-between gap-2 text-xs"
                          >
                            <button
                              type="button"
                              onClick={() => toggleSvgLayer(idx)}
                              className="inline-flex items-center gap-1.5 truncate text-slate-700 dark:text-slate-300"
                            >
                              {layer.visible ? (
                                <Eye className="h-3.5 w-3.5 text-teal-400" />
                              ) : (
                                <EyeOff className="h-3.5 w-3.5 text-slate-500" />
                              )}
                              <span className="truncate">{layer.label}</span>
                            </button>
                            <div className="flex gap-1">
                              <button
                                type="button"
                                onClick={() => moveSvgLayer(idx, -1)}
                                aria-label={`Move ${layer.label} up`}
                                className="rounded p-1 hover:bg-slate-200 dark:hover:bg-slate-800"
                              >
                                <ArrowUp className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveSvgLayer(idx, 1)}
                                aria-label={`Move ${layer.label} down`}
                                className="rounded p-1 hover:bg-slate-200 dark:hover:bg-slate-800"
                              >
                                <ArrowDown className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {svgTexts.length > 0 && (
                    <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        Live Text Labels
                      </p>
                      <div className="mt-2 space-y-1.5">
                        {svgTexts.slice(0, 12).map((item) => (
                          <input
                            key={item.idx}
                            type="text"
                            value={item.text}
                            onChange={(e) => updateSvgTextNode(item.idx, e.target.value)}
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* TAB 5: Autonomous Deep Research Agent */}
      {activeTab === 'research' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930]">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            JEE &amp; WBJEE Deep Web Research
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Run multi-step cited research on college cutoffs, chapter weightage trends, and exam updates.
          </p>

          <form onSubmit={handleStartResearch} className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={researchQuery}
              onChange={(e) => setResearchQuery(e.target.value)}
              className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
            />
            <button
              type="submit"
              disabled={researchLoading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 whitespace-nowrap"
            >
              {researchLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              Run Research
            </button>
          </form>

          {researchError && (
            <p className="mt-3 rounded-xl bg-rose-50 p-3 text-xs text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
              {researchError}
            </p>
          )}

          {researchSteps.length > 0 && (
            <div className="mt-4 space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-[#0B1020]">
              <p className="text-[11px] font-bold text-indigo-600 dark:text-teal-300">
                Live Research Progress
              </p>
              {researchSteps.slice(-6).map((st, idx) => (
                <p key={idx} className="text-xs text-slate-600 dark:text-slate-300">
                  • {st.text}
                </p>
              ))}
            </div>
          )}

          {researchReport && (
            <div className="mt-4 whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-[#0B1020] dark:text-slate-200">
              {researchReport}
            </div>
          )}
        </section>
      )}

      {/* TAB 6: Interactive Concept World (Genie 4 WebRTC) */}
      {activeTab === 'world' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930]">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Interactive Science Concept World (Genie 4)
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Explore an interactive real-time lab simulation (720p WebRTC, max 120s per session). Use WASD or Arrow keys to navigate and click Stop when done.
          </p>

          <div className="mt-4 space-y-3">
            <textarea
              rows={2}
              value={worldPrompt}
              onChange={(e) => setWorldPrompt(e.target.value)}
              disabled={worldStatus !== 'idle'}
              className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
            />

            <div className="flex flex-wrap items-center gap-2">
              {worldStatus === 'idle' ? (
                <button
                  type="button"
                  onClick={handleStartGenieWorld}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
                >
                  <Play className="h-4 w-4" />
                  Launch Concept World
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStopGenieWorld}
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-500"
                >
                  <Square className="h-4 w-4" />
                  Stop &amp; End Session
                </button>
              )}

              {worldStatus === 'live' && (
                <div className="flex flex-1 items-center gap-2">
                  <input
                    type="text"
                    value={steerInput}
                    onChange={(e) => setSteerInput(e.target.value)}
                    placeholder="Steer scene (e.g., move closer to the glass prism)"
                    className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (steerInput.trim() && genieSteerRef.current) {
                        void genieSteerRef.current(steerInput.trim());
                        setSteerInput('');
                      }
                    }}
                    className="rounded-xl bg-teal-500 px-3 py-2 text-xs font-semibold text-slate-950"
                  >
                    Steer
                  </button>
                </div>
              )}
            </div>

            {worldError && (
              <p className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
                {worldError}
              </p>
            )}

            <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 dark:border-slate-800">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                className="h-full w-full object-cover"
              />
              {worldStatus === 'idle' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center text-xs text-slate-400">
                  <Globe className="mb-2 h-8 w-8 text-indigo-400/70" />
                  Ready to launch live interactive simulation.
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
