'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

export type SaveState = 'saved' | 'saving' | 'offline';

/**
 * Saves answers in the background. Waits until typing pauses, sends one request at a time so an
 * older answer can never overwrite a newer one, and keeps retrying while the connection is down.
 */
class AnswerQueue {
  private pending = new Map<string, string>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private busy = false;
  private stopped = false;

  constructor(
    private url: string,
    private onState: (s: SaveState) => void,
    private onClosed: () => void
  ) {}

  add(questionId: string, answer: string) {
    if (this.stopped) return;
    this.pending.set(questionId, answer);
    this.onState('saving');
    this.schedule(700);
  }

  private schedule(ms: number) {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.send(), ms);
  }

  private async send() {
    if (this.busy || this.stopped) return;
    const next = this.pending.entries().next();
    if (next.done) return;
    const [questionId, answer] = next.value;
    this.busy = true;
    let ok = false;
    try {
      const res = await fetch(this.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId, answer }),
      });
      if (res.status === 403) {
        this.stop();
        this.onClosed();
        return;
      }
      // A 4xx will not get better by trying again
      ok = res.ok || (res.status >= 400 && res.status < 500);
    } catch {
      // offline: retried below
    } finally {
      this.busy = false;
    }
    if (this.stopped) return;
    if (ok && this.pending.get(questionId) === answer) this.pending.delete(questionId);
    if (this.pending.size > 0) this.schedule(ok ? 0 : 3000);
    this.onState(!ok ? 'offline' : this.pending.size > 0 ? 'saving' : 'saved');
  }

  /** Last chance to save when the tab is closing */
  beacon = () => {
    if (this.stopped) return;
    for (const [questionId, answer] of this.pending) {
      navigator.sendBeacon?.(this.url, new Blob([JSON.stringify({ questionId, answer })], { type: 'application/json' }));
    }
  };

  resume() {
    this.stopped = false;
    if (this.pending.size > 0) this.schedule(0);
  }

  stop() {
    this.stopped = true;
    if (this.timer) clearTimeout(this.timer);
  }
}

export function useAnswerSync(accessCode: string, onClosed: () => void) {
  const [saveState, setSaveState] = useState<SaveState>('saved');
  const queue = useMemo(
    () => new AnswerQueue(`/api/test/${accessCode}/answer`, setSaveState, onClosed),
    [accessCode, onClosed]
  );

  useEffect(() => {
    queue.resume();
    window.addEventListener('pagehide', queue.beacon);
    return () => {
      window.removeEventListener('pagehide', queue.beacon);
      queue.stop();
    };
  }, [queue]);

  const save = useCallback((questionId: string, answer: string) => queue.add(questionId, answer), [queue]);
  const pause = useCallback(() => queue.stop(), [queue]);
  const resume = useCallback(() => queue.resume(), [queue]);
  return { save, pause, resume, saveState };
}
