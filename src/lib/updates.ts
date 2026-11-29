// Updates: Movie Monkey asks the latest GitHub release whether there's a newer
// version (latest.json, published by scripts/release-mac.sh), downloads it in
// the background when asked, checks its signature, installs it and restarts.
// Only the version check reaches the internet; nothing about the library is sent.

import { create } from 'zustand';
import { isTauri } from './api';

type Update = import('@tauri-apps/plugin-updater').Update;

export type UpdateStatus =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'current'; checkedAt: number }
  | { kind: 'available'; version: string; notes: string | null; dismissed: boolean }
  | { kind: 'downloading'; version: string; done: number; total: number | null }
  | { kind: 'restarting'; version: string }
  | { kind: 'error'; message: string; during: 'check' | 'install' };

const AUTO_KEY = 'mm.updates.auto';
const DAY = 24 * 60 * 60 * 1000;

let pending: Update | null = null;

interface UpdatesState {
  status: UpdateStatus;
  /** Check by itself once a day (on by default). */
  auto: boolean;
  setAuto: (on: boolean) => void;
  check: (opts?: { quiet?: boolean }) => Promise<void>;
  install: () => Promise<void>;
  dismiss: () => void;
}

export const useUpdates = create<UpdatesState>((set, get) => ({
  status: { kind: 'idle' },
  auto: localStorage.getItem(AUTO_KEY) !== 'off',
  setAuto: (on) => {
    localStorage.setItem(AUTO_KEY, on ? 'on' : 'off');
    set({ auto: on });
  },
  check: async ({ quiet = false } = {}) => {
    if (!isTauri) return;
    const now = get().status.kind;
    if (now === 'checking' || now === 'downloading' || now === 'restarting') return;
    set({ status: { kind: 'checking' } });
    try {
      const { check } = await import('@tauri-apps/plugin-updater');
      const update = await check();
      if (update) {
        pending = update;
        set({ status: { kind: 'available', version: update.version, notes: update.body ?? null, dismissed: false } });
      } else {
        set({ status: { kind: 'current', checkedAt: Date.now() } });
      }
    } catch (e) {
      // A background check that fails (offline, GitHub down) stays quiet.
      set({ status: quiet ? { kind: 'idle' } : { kind: 'error', message: errorText(e), during: 'check' } });
    }
  },
  install: async () => {
    if (!pending) return;
    const version = pending.version;
    set({ status: { kind: 'downloading', version, done: 0, total: null } });
    try {
      let done = 0;
      let total: number | null = null;
      await pending.downloadAndInstall((ev) => {
        if (ev.event === 'Started') total = ev.data.contentLength ?? null;
        if (ev.event === 'Progress') done += ev.data.chunkLength;
        set({ status: { kind: 'downloading', version, done, total } });
      });
      set({ status: { kind: 'restarting', version } });
      const { relaunch } = await import('@tauri-apps/plugin-process');
      await relaunch();
    } catch (e) {
      set({ status: { kind: 'error', message: errorText(e), during: 'install' } });
    }
  },
  dismiss: () => {
    const s = get().status;
    if (s.kind === 'available') set({ status: { ...s, dismissed: true } });
  },
}));

function errorText(e: unknown): string {
  const text = e instanceof Error ? e.message : String(e);
  return text || "Couldn't check for updates.";
}

/** Checks a little after launch, then once a day while Movie Monkey stays open. */
export function startUpdateChecks() {
  if (!isTauri) return;
  const tick = () => {
    if (useUpdates.getState().auto) void useUpdates.getState().check({ quiet: true });
  };
  setTimeout(tick, 8000);
  setInterval(tick, DAY);
}
