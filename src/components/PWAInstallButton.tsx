import React, { useEffect, useState } from 'react';
import { CheckCircle2, Download, Laptop, Smartphone, Terminal, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

const WINDOWS_BAT_SCRIPT = `@echo off
title JEE Streak - Offline Mode
cd /d "%~dp0"
if not exist "node_modules" (
  echo Installing dependencies first time only...
  call npm install
)
if not exist "dist\\index.html" (
  echo Building offline app bundle...
  call npm run build
)
echo Starting JEE Streak locally on http://localhost:3000 ...
start "" "http://localhost:3000"
set NODE_ENV=production
npx tsx server.ts
pause
`;

const MAC_LINUX_SCRIPT = `#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
if [ ! -d "node_modules" ]; then
  echo "Installing dependencies (first time only)..."
  npm install
fi
if [ ! -f "dist/index.html" ]; then
  echo "Building offline app bundle..."
  npm run build
fi
(sleep 1.5 && (open "http://localhost:3000" 2>/dev/null || xdg-open "http://localhost:3000" 2>/dev/null || true)) &
NODE_ENV=production npx tsx server.ts
`;

function triggerTextDownload(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const PWAInstallButton: React.FC<{ label?: string; compact?: boolean }> = ({
  label = 'Offline 1-Click App',
  compact = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showOfflineModal, setShowOfflineModal] = useState(false);
  const [swReady, setSwReady] = useState(false);

  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then(() => setSwReady(true))
        .catch(() => setSwReady(false));
    }
  }, []);

  // When already running inside the installed standalone PWA, keep sidebar clean
  if (isInstalled && compact) return null;

  if (isInstalled && !compact) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-xl border border-teal-400/40 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 dark:bg-teal-950/40 dark:text-teal-300">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        Installed · Offline Ready
      </span>
    );
  }

  const handlePrimaryClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowOfflineModal(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handlePrimaryClick}
        className={`inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-teal-500 font-semibold text-white shadow-xs transition-opacity hover:opacity-95 whitespace-nowrap shrink-0 ${
          compact ? 'w-full px-3 py-2 text-xs' : 'px-4 py-2 text-sm'
        }`}
      >
        <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {isInstallable ? label : label}
      </button>

      {showOfflineModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="offline-launch-modal-title"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#111930]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="offline-launch-modal-title"
                  className="font-display text-lg font-bold text-slate-900 dark:text-white"
                >
                  Use JEE Streak Offline in 1 Click
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  All habits, exam countdowns, Pomodoro timer, syllabus, mocks &amp; notes save locally in your browser with zero internet required.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowOfflineModal(false)}
                aria-label="Close offline guide"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {swReady && (
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-teal-400/35 bg-teal-50 px-3 py-2 text-xs font-medium text-teal-800 dark:bg-teal-950/35 dark:text-teal-200">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-500" aria-hidden="true" />
                Offline service worker cache is active on this device.
              </div>
            )}

            <div className="mt-4 space-y-3">
              {/* Option 1: PWA Install */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-[#0B1020]">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                  {isIOS ? (
                    <Smartphone className="h-4 w-4 text-indigo-500" />
                  ) : (
                    <Laptop className="h-4 w-4 text-indigo-500" />
                  )}
                  Option 1: 1-Click App Icon (Phone or PC — Recommended)
                </div>
                {isIOS ? (
                  <ol className="mt-2 list-decimal space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-300">
                    <li>Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.</li>
                    <li>Tap <strong>Add to Home Screen</strong> → <strong>Add</strong>.</li>
                    <li>Open JEE Streak from your Home Screen in 1 tap — works offline.</li>
                  </ol>
                ) : (
                  <ol className="mt-2 list-decimal space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-300">
                    <li>Open the app URL directly in Chrome, Edge, or Brave (outside preview frames).</li>
                    <li>Click the <strong>Install App</strong> icon in the address bar (or menu → <em>Install JEE Streak</em>).</li>
                    <li>Pin it to your Desktop, Taskbar, or Phone Home Screen for 1-click offline launch.</li>
                  </ol>
                )}
              </div>

              {/* Option 2: Local Node.js 1-Click Launcher */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-[#0B1020]">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                  <Terminal className="h-4 w-4 text-teal-500" />
                  Option 2: 1-Click Local Node.js Launcher (PC / Laptop)
                </div>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                  If you download this project folder to your computer with Node.js installed, double-click the launcher file to start JEE Streak offline and auto-open it:
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => triggerTextDownload('start-offline.bat', WINDOWS_BAT_SCRIPT)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Windows (.bat)
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerTextDownload('start-offline.command', MAC_LINUX_SCRIPT)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#111930] dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Mac / Linux (.command)
                  </button>
                </div>
                <p className="mt-2 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  Or run once in terminal: <code className="text-indigo-600 dark:text-teal-300">npm run offline</code>
                </p>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowOfflineModal(false)}
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="no-print fixed bottom-20 left-4 z-40 flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg md:bottom-5"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      Offline Mode — Habits &amp; study logs stay saved locally.
    </div>
  );
};
