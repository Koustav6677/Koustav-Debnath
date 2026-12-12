import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Copy,
  Flame,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Send,
  Trophy,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { AppState, StudyRoomState, StudySession, Subject } from '../types';
import { addDaysToDateKey, getISTParts } from '../lib/dateUtils';
import { computeStreaks } from '../lib/gamification';
import { t } from '../data/i18n';

interface RoomDirectoryItem {
  roomCode: string;
  name: string;
  topic: string;
  onlineCount: number;
  memberCount: number;
  timerRunning: boolean;
  timerPreset: '25/5' | '50/10';
}

interface RoomsPageProps {
  state: AppState;
  nowMs: number;
  onUpdateHandle: (handle: string) => void;
  onLogPomodoroToLocal: (session: Omit<StudySession, 'id' | 'createdAt'>) => void;
}

export const RoomsPage: React.FC<RoomsPageProps> = ({
  state,
  nowMs,
  onUpdateHandle,
  onLogPomodoroToLocal,
}) => {
  const lang = state.profile.language;
  const todayKey = getISTParts(nowMs).dateKey;

  const [directory, setDirectory] = useState<RoomDirectoryItem[]>([]);
  const [activeRoomCode, setActiveRoomCode] = useState<string>('JEE2027');
  const [roomState, setRoomState] = useState<StudyRoomState | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [wsError, setWsError] = useState<string | null>(null);

  // Create / Join inputs
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomTopic, setNewRoomTopic] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Member status & room chat
  const [statusText, setStatusText] = useState('Solving JEE PYQs');
  const [chatInput, setChatInput] = useState('');
  const [autoLogSubject, setAutoLogSubject] = useState<Subject>('Physics');
  const [copiedCode, setCopiedCode] = useState(false);

  // Persistent anonymous member ID for this browser
  const memberIdRef = useRef<string>('');
  if (!memberIdRef.current) {
    try {
      const saved = window.localStorage.getItem('jee_streak_room_member_id');
      if (saved) {
        memberIdRef.current = saved;
      } else {
        const fresh = `anon-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
        window.localStorage.setItem('jee_streak_room_member_id', fresh);
        memberIdRef.current = fresh;
      }
    } catch {
      memberIdRef.current = `anon-${Date.now().toString(36)}`;
    }
  }

  const wsRef = useRef<WebSocket | null>(null);
  const lastCompletedCountRef = useRef<number>(0);

  // Real local study minutes for leaderboard sync
  const { todayMinutes, weeklyMinutes, currentStreak } = useMemo(() => {
    const todayMin = state.studySessions
      .filter((s) => s.date === todayKey)
      .reduce((acc, s) => acc + s.minutes, 0);

    const last7Keys = new Set(
      Array.from({ length: 7 }, (_, i) => addDaysToDateKey(todayKey, -i))
    );
    const weekMin = state.studySessions
      .filter((s) => last7Keys.has(s.date))
      .reduce((acc, s) => acc + s.minutes, 0);

    const activeHabits = state.habits.filter((h) => !h.archived);
    const { currentStreak: st } = computeStreaks(state.dayLogs, activeHabits, todayKey);
    return { todayMinutes: todayMin, weeklyMinutes: weekMin, currentStreak: st };
  }, [state.studySessions, state.habits, state.dayLogs, todayKey]);

  const fetchDirectory = async () => {
    try {
      const res = await fetch('/api/rooms');
      if (res.ok) {
        const data = await res.json();
        setDirectory(data.rooms ?? []);
      }
    } catch {
      // Offline fallback handled by indicator
    }
  };

  useEffect(() => {
    void fetchDirectory();
  }, []);

  // Real WebSocket connection to authoritative server room state
  useEffect(() => {
    let closedByEffect = false;
    let reconnectTimer: number | null = null;

    const connect = () => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws/rooms`);
      wsRef.current = ws;

      ws.onopen = () => {
        setWsConnected(true);
        setWsError(null);
        ws.send(
          JSON.stringify({
            type: 'room:join',
            roomCode: activeRoomCode,
            memberId: memberIdRef.current,
            handle: state.profile.anonymousHandle,
            targetExam:
              state.profile.targetExam === 'wbjee'
                ? 'WBJEE 2027'
                : state.profile.targetExam === 'jee_main'
                ? 'JEE Main 2027'
                : 'JEE + WBJEE',
            todayMinutes,
            weeklyMinutes,
            streak: currentStreak,
            statusText,
          })
        );
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.room) {
            const incoming = msg.room as StudyRoomState;
            setRoomState(incoming);
            setDirectory((prev) =>
              prev.map((item) =>
                item.roomCode === incoming.roomCode
                  ? {
                      ...item,
                      onlineCount: incoming.members.filter((m) => m.online).length,
                      memberCount: incoming.members.length,
                      timerRunning: incoming.timer.isRunning,
                      timerPreset: incoming.timer.preset,
                    }
                  : item
              )
            );
            if (
              msg.type === 'timer:completed' &&
              incoming.timer.completedSessions > lastCompletedCountRef.current
            ) {
              lastCompletedCountRef.current = incoming.timer.completedSessions;
              const mins = incoming.timer.preset === '50/10' ? 50 : 25;
              onLogPomodoroToLocal({
                date: getISTParts().dateKey,
                subject: autoLogSubject,
                minutes: mins,
                source: 'pomodoro',
                note: `Shared Room ${incoming.roomCode} sprint`,
              });
            } else {
              lastCompletedCountRef.current = incoming.timer.completedSessions;
            }
          }
        } catch {
          // ignore malformed frame
        }
      };

      ws.onerror = () => {
        setWsError('Live room sync paused. Reconnecting automatically…');
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (!closedByEffect) {
          reconnectTimer = window.setTimeout(connect, 3000);
        }
      };
    };

    connect();

    return () => {
      closedByEffect = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, [activeRoomCode]);

  // Sync updated hours/handle/status live whenever local stats change
  useEffect(() => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(
      JSON.stringify({
        type: 'member:sync',
        handle: state.profile.anonymousHandle,
        todayMinutes,
        weeklyMinutes,
        streak: currentStreak,
        statusText,
      })
    );
  }, [state.profile.anonymousHandle, todayMinutes, weeklyMinutes, currentStreak, statusText]);

  const sendTimerControl = (action: string, preset?: '25/5' | '50/10') => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(JSON.stringify({ type: 'timer:control', action, preset }));
  };

  const sendRoomChat = (e: React.FormEvent) => {
    e.preventDefault();
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN || !chatInput.trim()) return;
    ws.send(
      JSON.stringify({
        type: 'room:chat',
        id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text: chatInput.trim(),
      })
    );
    setChatInput('');
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomName.trim()) return;
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newRoomName.trim(),
          topic: newRoomTopic.trim() || 'Anonymous JEE Main & WBJEE Study Squad',
        }),
      });
      const data = await res.json();
      if (res.ok && data.room?.roomCode) {
        setActiveRoomCode(data.room.roomCode);
        setShowCreateForm(false);
        setNewRoomName('');
        setNewRoomTopic('');
        void fetchDirectory();
      }
    } catch {
      setWsError('Unable to create room while offline.');
    }
  };

  // Live visual countdown derived from authoritative server snapshot
  const displayedRemainingSec = useMemo(() => {
    if (!roomState) return 25 * 60;
    const tState = roomState.timer;
    if (!tState.isRunning) return tState.remainingSec;
    const elapsed = Math.floor((nowMs - tState.updatedAt) / 1000);
    return Math.max(0, tState.remainingSec - Math.max(0, elapsed));
  }, [roomState, nowMs]);

  const formatMMSS = (sec: number) =>
    `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {t(lang, 'roomsTitle')}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Anonymous peer study squads · Real-time shared Pomodoro timer · Weekly study hours leaderboard
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${
              wsConnected
                ? 'bg-teal-500/15 text-teal-700 dark:text-teal-300'
                : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
            }`}
          >
            {wsConnected ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            {wsConnected ? 'Live Sync' : 'Reconnecting'}
          </span>
          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            {t(lang, 'createRoom')}
          </button>
        </div>
      </div>

      {wsError && (
        <div className="rounded-xl border border-amber-400/40 bg-amber-50 px-4 py-2.5 text-xs text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
          {wsError}
        </div>
      )}

      {/* Create Anonymous Group Form */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateRoom}
          className="rounded-2xl border border-indigo-400/50 bg-white p-5 dark:bg-[#111930]"
        >
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Create an Anonymous Study Group
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              value={newRoomName}
              onChange={(e) => setNewRoomName(e.target.value)}
              placeholder="Group name (e.g., Kolkata Droppers 2027)"
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
            />
            <input
              type="text"
              value={newRoomTopic}
              onChange={(e) => setNewRoomTopic(e.target.value)}
              placeholder="Focus goal (e.g., Daily 50/10 Maths + Physics)"
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
            />
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              Create &amp; Join
            </button>
          </div>
        </form>
      )}

      {/* Room Switcher + Join by Code */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111930]">
        <div className="flex flex-wrap items-center gap-2">
          {directory.map((r) => (
            <button
              key={r.roomCode}
              type="button"
              onClick={() => setActiveRoomCode(r.roomCode)}
              className={`rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                activeRoomCode === r.roomCode
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-teal-400 dark:bg-teal-950/35 dark:text-teal-300'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300'
              }`}
            >
              <div className="font-semibold">{r.name}</div>
              <div className="font-mono text-[10px] opacity-75">
                {r.roomCode} · {r.onlineCount} online
              </div>
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!joinCodeInput.trim()) return;
            setActiveRoomCode(joinCodeInput.trim().toUpperCase());
            setJoinCodeInput('');
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={joinCodeInput}
            onChange={(e) => setJoinCodeInput(e.target.value)}
            placeholder="Room code…"
            className="w-32 rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs uppercase text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
          />
          <button
            type="submit"
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
          >
            {t(lang, 'joinRoom')}
          </button>
        </form>
      </section>

      {/* Active Room Content */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Shared Pomodoro Timer + Your Anonymous Identity */}
        <section className="space-y-5 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-mono text-xs font-semibold text-indigo-600 dark:text-teal-300">
                  ROOM {roomState?.roomCode ?? activeRoomCode}
                </p>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  {roomState?.name ?? 'Connecting to room…'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {roomState?.topic}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(roomState?.roomCode ?? activeRoomCode);
                  setCopiedCode(true);
                  setTimeout(() => setCopiedCode(false), 1800);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
              >
                <Copy className="h-3.5 w-3.5" />
                {copiedCode ? 'Copied' : 'Copy Code'}
              </button>
            </div>

            {/* Shared Pomodoro Controls */}
            <div className="mt-5 rounded-2xl bg-slate-50 p-5 text-center dark:bg-[#0B1020]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-indigo-600 dark:text-teal-300">
                  {t(lang, 'sharedPomodoro')} ·{' '}
                  {roomState?.timer.phase === 'break' ? 'Break' : 'Focus'}
                </span>
                <div className="flex gap-1">
                  {(['25/5', '50/10'] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => sendTimerControl('preset', p)}
                      className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold ${
                        roomState?.timer.preset === p
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-3 font-mono text-5xl font-bold tabular-nums text-slate-900 dark:text-white">
                {formatMMSS(displayedRemainingSec)}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    sendTimerControl(roomState?.timer.isRunning ? 'pause' : 'start')
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
                >
                  {roomState?.timer.isRunning ? (
                    <Pause className="h-4 w-4" />
                  ) : (
                    <Play className="h-4 w-4" />
                  )}
                  {roomState?.timer.isRunning ? 'Pause All' : 'Start Together'}
                </button>
                <button
                  type="button"
                  onClick={() => sendTimerControl('reset')}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </button>
                <button
                  type="button"
                  onClick={() => sendTimerControl('switch_phase')}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                >
                  Switch Phase
                </button>
              </div>

              <div className="mt-4 flex items-center justify-center gap-2 text-[11px] text-slate-500">
                <span>Auto-log completed sprint to:</span>
                <select
                  aria-label="Auto-log subject"
                  value={autoLogSubject}
                  onChange={(e) => setAutoLogSubject(e.target.value as Subject)}
                  className="rounded border border-slate-300 bg-white px-2 py-0.5 text-slate-800 dark:border-slate-700 dark:bg-[#111930] dark:text-slate-200"
                >
                  <option value="Physics">Physics</option>
                  <option value="Chemistry">Chemistry</option>
                  <option value="Maths">Maths</option>
                </select>
              </div>
            </div>

            {/* Anonymous Handle & Current Focus Status */}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="room-handle" className="block text-[11px] font-semibold text-slate-500">
                  Your Anonymous Alias
                </label>
                <input
                  id="room-handle"
                  type="text"
                  value={state.profile.anonymousHandle}
                  onChange={(e) => onUpdateHandle(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="room-status" className="block text-[11px] font-semibold text-slate-500">
                  Studying Right Now
                </label>
                <input
                  id="room-status"
                  type="text"
                  value={statusText}
                  onChange={(e) => setStatusText(e.target.value)}
                  placeholder="e.g., Optics PYQs"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Right: Weekly Leaderboard + Live Room Check-ins */}
        <section className="space-y-5 lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930]">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Trophy className="h-4 w-4 text-amber-500" />
                {t(lang, 'weeklyLeaderboard')}
              </h2>
              <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                <Users className="h-3.5 w-3.5" />
                {roomState?.members.filter((m) => m.online).length ?? 0} live ·{' '}
                {roomState?.members.length ?? 0} total
              </span>
            </div>

            {!roomState || roomState.members.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                Share room code <strong>{activeRoomCode}</strong> with study friends to compare weekly study hours live.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                      <th className="py-2 pr-2">#</th>
                      <th className="py-2 pr-2">Aspirant</th>
                      <th className="py-2 pr-2 text-right">Today</th>
                      <th className="py-2 pr-2 text-right">7-Day Hours</th>
                      <th className="py-2 text-right">Streak</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {roomState.members.map((m, idx) => {
                      const isMe = m.memberId === memberIdRef.current;
                      return (
                        <tr
                          key={m.memberId}
                          className={
                            isMe ? 'bg-indigo-50/70 dark:bg-indigo-950/35' : ''
                          }
                        >
                          <td className="py-2.5 pr-2 font-mono font-bold text-slate-500">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 pr-2">
                            <div className="font-semibold text-slate-900 dark:text-white">
                              {m.handle} {isMe && '(You)'}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {m.targetExam} · {m.statusText} · {m.online ? 'Online' : 'Away'}
                            </div>
                          </td>
                          <td className="py-2.5 pr-2 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                            {(m.todayMinutes / 60).toFixed(1)}h
                          </td>
                          <td className="py-2.5 pr-2 text-right font-mono font-bold tabular-nums text-indigo-600 dark:text-teal-300">
                            {(m.weeklyMinutes / 60).toFixed(1)}h
                          </td>
                          <td className="py-2.5 text-right font-mono tabular-nums text-amber-600 dark:text-amber-400">
                            <span className="inline-flex items-center gap-0.5">
                              <Flame className="h-3.5 w-3.5" />
                              {m.streak}d
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Lightweight Study Room Check-in Feed */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930]">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Room Study Check-ins
            </h3>
            <div className="mt-3 max-h-40 space-y-2 overflow-y-auto pr-1">
              {!roomState || roomState.messages.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Post your focus goal for this sprint (e.g. &ldquo;Finishing 20 Electrostatics PYQs in this 25-min block&rdquo;).
                </p>
              ) : (
                roomState.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className="rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-[#0B1020]"
                  >
                    <span className="font-semibold text-indigo-600 dark:text-teal-300">
                      {msg.handle}:
                    </span>{' '}
                    <span className="text-slate-700 dark:text-slate-200">{msg.text}</span>
                  </div>
                ))
              )}
            </div>
            <form onSubmit={sendRoomChat} className="mt-3 flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Share a quick sprint check-in…"
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
              />
              <button
                type="submit"
                disabled={!wsConnected || !chatInput.trim()}
                aria-label="Send check-in"
                className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                Post
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
};
