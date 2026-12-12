import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  Circle,
  Info,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { AppState, QuickNote } from '../types';
import {
  GoogleTaskItem,
  GoogleTaskList,
  createGoogleTask,
  deleteGoogleTask,
  fetchGoogleTaskLists,
  fetchGoogleTasks,
  getWorkspaceAccessToken,
  googleWorkspaceSignIn,
  initWorkspaceAuth,
  updateGoogleTaskStatus,
  workspaceLogout,
} from '../lib/workspaceAuth';

interface WorkspaceTasksNotesPanelProps {
  state: AppState;
  onAddQuickNote: (note: Omit<QuickNote, 'id' | 'updatedAt'>) => void;
  onDeleteQuickNote: (id: string) => void;
}

export const WorkspaceTasksNotesPanel: React.FC<WorkspaceTasksNotesPanelProps> = ({
  state,
  onAddQuickNote,
  onDeleteQuickNote,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => getWorkspaceAccessToken());
  const [signingIn, setSigningIn] = useState(false);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [tasksError, setTasksError] = useState<string | null>(null);

  const [lists, setLists] = useState<GoogleTaskList[]>([]);
  const [selectedListId, setSelectedListId] = useState<string>('');
  const [tasks, setTasks] = useState<GoogleTaskItem[]>([]);
  const [newTaskTitle, setNewTaskTitle] = useState('');

  // Mandatory explicit confirmation modal before any Google Tasks update/delete mutation
  const [pendingAction, setPendingAction] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    execute: () => Promise<void>;
  } | null>(null);

  // Local Keep-style Quick Notes state
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [noteColor, setNoteColor] = useState<QuickNote['color']>('indigo');

  useEffect(() => {
    const unsub = initWorkspaceAuth(
      (u, tok) => {
        setUser(u);
        setToken(tok);
      },
      () => {
        setUser(null);
        setToken(null);
      }
    );
    return () => unsub();
  }, []);

  const loadTasksForToken = async (tok: string, listOverride?: string) => {
    setTasksLoading(true);
    setTasksError(null);
    try {
      const fetchedLists = await fetchGoogleTaskLists(tok);
      setLists(fetchedLists);
      const targetId = listOverride || selectedListId || fetchedLists[0]?.id || '';
      setSelectedListId(targetId);
      if (targetId) {
        const fetchedTasks = await fetchGoogleTasks(tok, targetId);
        setTasks(fetchedTasks);
      } else {
        setTasks([]);
      }
    } catch (err) {
      setTasksError(err instanceof Error ? err.message : 'Unable to load Google Tasks.');
    } finally {
      setTasksLoading(false);
    }
  };

  const handleSignIn = async () => {
    setSigningIn(true);
    setTasksError(null);
    try {
      const res = await googleWorkspaceSignIn();
      setUser(res.user);
      setToken(res.accessToken);
      await loadTasksForToken(res.accessToken);
    } catch (err) {
      setTasksError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await workspaceLogout();
    setUser(null);
    setToken(null);
    setLists([]);
    setTasks([]);
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !selectedListId || !newTaskTitle.trim()) return;
    setTasksLoading(true);
    setTasksError(null);
    try {
      await createGoogleTask(token, selectedListId, {
        title: newTaskTitle.trim(),
        notes: 'Created from JEE Streak',
      });
      setNewTaskTitle('');
      await loadTasksForToken(token, selectedListId);
    } catch (err) {
      setTasksError(err instanceof Error ? err.message : 'Could not create task.');
    } finally {
      setTasksLoading(false);
    }
  };

  const requestToggleTask = (task: GoogleTaskItem) => {
    if (!token || !selectedListId) return;
    const nextStatus = task.status === 'completed' ? 'needsAction' : 'completed';
    setPendingAction({
      title: nextStatus === 'completed' ? 'Mark Google Task Complete?' : 'Reopen Google Task?',
      description: `Update "${task.title}" in your Google Tasks list to "${nextStatus === 'completed' ? 'Completed' : 'Needs Action'}"?`,
      confirmLabel: 'Confirm Update',
      execute: async () => {
        await updateGoogleTaskStatus(token, selectedListId, task.id, nextStatus);
        await loadTasksForToken(token, selectedListId);
      },
    });
  };

  const requestDeleteTask = (task: GoogleTaskItem) => {
    if (!token || !selectedListId) return;
    setPendingAction({
      title: 'Delete Google Task?',
      description: `Permanently delete "${task.title}" from your Google Tasks list? This cannot be undone.`,
      confirmLabel: 'Delete Task',
      execute: async () => {
        await deleteGoogleTask(token, selectedListId, task.id);
        await loadTasksForToken(token, selectedListId);
      },
    });
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() && !noteBody.trim()) return;
    onAddQuickNote({
      title: noteTitle.trim() || 'Study Note',
      content: noteBody.trim(),
      color: noteColor,
    });
    setNoteTitle('');
    setNoteBody('');
  };

  const noteCardTones: Record<QuickNote['color'], string> = {
    slate: 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0B1020]',
    indigo: 'border-indigo-200 bg-indigo-50/60 dark:border-indigo-500/30 dark:bg-indigo-950/30',
    teal: 'border-teal-200 bg-teal-50/60 dark:border-teal-500/30 dark:bg-teal-950/30',
    amber: 'border-amber-200 bg-amber-50/60 dark:border-amber-500/30 dark:bg-amber-950/25',
    rose: 'border-rose-200 bg-rose-50/60 dark:border-rose-500/30 dark:bg-rose-950/25',
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Google Tasks Integration */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930] lg:col-span-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Google Tasks Sync
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Sync JEE revision reminders and weak-topic action items with your Google Tasks.
            </p>
          </div>
          {user && token && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => loadTasksForToken(token, selectedListId)}
                aria-label="Refresh Google Tasks"
                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          )}
        </div>

        {!token ? (
          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-5 text-center dark:border-slate-800 dark:bg-[#0B1020]">
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Optional: connect your Google account to view and manage your Google Tasks directly here. Your token stays in memory only.
            </p>
            <button
              type="button"
              onClick={handleSignIn}
              disabled={signingIn}
              className="mt-4 inline-flex items-center gap-3 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 shadow-xs hover:bg-slate-50 transition-colors"
            >
              <svg className="h-5 w-5" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
              </svg>
              {signingIn ? 'Connecting…' : 'Sign in with Google'}
            </button>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {lists.length > 0 && (
              <select
                aria-label="Google Task List"
                value={selectedListId}
                onChange={(e) => {
                  setSelectedListId(e.target.value);
                  void loadTasksForToken(token, e.target.value);
                }}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
              >
                {lists.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.title}
                  </option>
                ))}
              </select>
            )}

            <form onSubmit={handleCreateTask} className="flex gap-2">
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Add a task to Google Tasks…"
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
              />
              <button
                type="submit"
                disabled={tasksLoading || !newTaskTitle.trim()}
                className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </form>

            {tasksLoading ? (
              <div className="flex items-center justify-center py-6 text-xs text-slate-500">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Syncing tasks…
              </div>
            ) : tasks.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-500">No tasks in this list yet.</p>
            ) : (
              <ul className="max-h-64 space-y-2 overflow-y-auto pr-1">
                {tasks.map((task) => {
                  const done = task.status === 'completed';
                  return (
                    <li
                      key={task.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-800 dark:bg-[#0B1020]"
                    >
                      <button
                        type="button"
                        onClick={() => requestToggleTask(task)}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left"
                      >
                        {done ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-500" />
                        ) : (
                          <Circle className="h-4 w-4 shrink-0 text-slate-400" />
                        )}
                        <span
                          className={`truncate ${
                            done
                              ? 'text-slate-400 line-through'
                              : 'text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          {task.title}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => requestDeleteTask(task)}
                        aria-label={`Delete task ${task.title}`}
                        className="rounded p-1 text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {tasksError && (
          <p className="mt-3 rounded-xl bg-rose-50 p-3 text-xs text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
            {tasksError}
          </p>
        )}
      </section>

      {/* Keep-Style Quick Revision Notes Board */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930] lg:col-span-6">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <StickyNote className="h-4 w-4 text-amber-500" />
              Quick Formula &amp; Revision Notes
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Keep-style pinned cards saved locally on your device (included in JSON backups).
            </p>
          </div>
        </div>

        <div className="mt-3 flex items-start gap-2 rounded-xl bg-slate-50 p-2.5 text-[11px] text-slate-500 dark:bg-[#0B1020] dark:text-slate-400">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-400" />
          <span>
            Google Keep&apos;s official API is restricted to enterprise Workspace domains with admin delegation, so JEE Streak provides this offline Keep-style board locally.
          </span>
        </div>

        <form onSubmit={handleSaveNote} className="mt-4 space-y-2.5">
          <input
            type="text"
            value={noteTitle}
            onChange={(e) => setNoteTitle(e.target.value)}
            placeholder="Note title (e.g., Electrostatics Gauss Law tricks)"
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
          />
          <textarea
            rows={2}
            value={noteBody}
            onChange={(e) => setNoteBody(e.target.value)}
            placeholder="Write a formula, organic exception, or WBJEE paper strategy…"
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
          />
          <div className="flex items-center justify-between gap-2">
            <div className="flex gap-1.5">
              {(['indigo', 'teal', 'amber', 'rose', 'slate'] as QuickNote['color'][]).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setNoteColor(c)}
                  aria-label={`Note color ${c}`}
                  className={`h-5 w-5 rounded-full border ${
                    noteColor === c ? 'ring-2 ring-indigo-500 ring-offset-1' : ''
                  } ${
                    c === 'indigo'
                      ? 'bg-indigo-500'
                      : c === 'teal'
                      ? 'bg-teal-400'
                      : c === 'amber'
                      ? 'bg-amber-400'
                      : c === 'rose'
                      ? 'bg-rose-400'
                      : 'bg-slate-400'
                  }`}
                />
              ))}
            </div>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              Save Note
            </button>
          </div>
        </form>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {state.quickNotes.length === 0 ? (
            <p className="col-span-2 py-4 text-center text-xs text-slate-500">
              No quick notes yet. Pin your favorite NCERT exceptions or formula reminders.
            </p>
          ) : (
            state.quickNotes.map((note) => (
              <article
                key={note.id}
                className={`rounded-xl border p-3 ${noteCardTones[note.color]}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                    {note.title}
                  </h4>
                  <button
                    type="button"
                    onClick={() => onDeleteQuickNote(note.id)}
                    aria-label={`Delete note ${note.title}`}
                    className="text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-1.5 whitespace-pre-wrap text-xs text-slate-600 dark:text-slate-300">
                  {note.content}
                </p>
              </article>
            ))
          )}
        </div>
      </section>

      {/* Mandatory Confirmation Dialog for Mutating Google Tasks */}
      {pendingAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-[#111930]">
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {pendingAction.title}
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              {pendingAction.description}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const fn = pendingAction.execute;
                  setPendingAction(null);
                  setTasksLoading(true);
                  try {
                    await fn();
                  } catch (err) {
                    setTasksError(err instanceof Error ? err.message : 'Action failed.');
                  } finally {
                    setTasksLoading(false);
                  }
                }}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
              >
                {pendingAction.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
