'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const BROADCAST_CHANNEL_NAME = 'shopminh247-live-sync';

export function broadcastStoreMutation(version?: number): void {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return;
  try {
    const ch = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    ch.postMessage({ type: 'store-updated', version: version ?? Date.now(), ts: Date.now() });
    ch.close();
  } catch {
    // Ignore unsupported BroadcastChannel contexts
  }
}

interface UseLiveSyncOptions<T extends { version: number; updatedAt: string }> {
  endpoint: string;
  initialData?: T | null;
  pollIntervalMs?: number;
  enabled?: boolean;
  onSynced?: (data: T) => void;
}

export function useLiveSync<T extends { version: number; updatedAt: string }>({
  endpoint,
  initialData = null,
  pollIntervalMs = 3000,
  enabled = true,
  onSynced,
}: UseLiveSyncOptions<T>) {
  const [data, setData] = useState<T | null>(initialData);
  const [loading, setLoading] = useState<boolean>(!initialData);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(
    initialData?.updatedAt ?? null
  );

  const versionRef = useRef<number>(initialData?.version ?? -1);
  const onSyncedRef = useRef(onSynced);
  onSyncedRef.current = onSynced;

  const fetchLatest = useCallback(
    async (force = false) => {
      if (!enabled) return;
      try {
        const url =
          !force && versionRef.current >= 0
            ? `${endpoint}?since=${versionRef.current}`
            : endpoint;
        const res = await fetch(url, { cache: 'no-store' });
        if (res.status === 401 || res.status === 403) {
          setError('UNAUTHORIZED');
          setLoading(false);
          return;
        }
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const json = (await res.json()) as T | { unchanged: true; version: number; updatedAt: string };
        setError(null);
        setConnected(true);
        if ('unchanged' in json && json.unchanged) {
          return;
        }
        const fresh = json as T;
        versionRef.current = fresh.version;
        setData(fresh);
        setLastSyncedAt(fresh.updatedAt);
        setLoading(false);
        onSyncedRef.current?.(fresh);
      } catch (err) {
        setConnected(false);
        setLoading(false);
        if (err instanceof Error) {
          setError(err.message);
        }
      }
    },
    [endpoint, enabled]
  );

  useEffect(() => {
    if (!enabled) return;
    void fetchLatest(true);
  }, [enabled, fetchLatest]);

  // Real-time SSE stream + BroadcastChannel + fallback version polling
  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;

    let es: EventSource | null = null;
    try {
      es = new EventSource('/api/sync/stream');
      es.addEventListener('connected', () => {
        setConnected(true);
      });
      es.addEventListener('sync', () => {
        void fetchLatest(false);
      });
      es.onerror = () => {
        // EventSource auto-reconnects; polling keeps data fresh on serverless hosts
      };
    } catch {
      // Fallback to polling only
    }

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
        channel.onmessage = () => {
          void fetchLatest(false);
        };
      } catch {
        channel = null;
      }
    }

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetchLatest(false);
      }
    }, pollIntervalMs);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void fetchLatest(false);
      }
    };
    const handleFocus = () => {
      void fetchLatest(false);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
      es?.close();
      channel?.close();
    };
  }, [enabled, fetchLatest, pollIntervalMs]);

  return {
    data,
    setData,
    loading,
    error,
    connected,
    lastSyncedAt,
    refresh: () => fetchLatest(true),
  };
}
