import { createHash } from 'node:crypto';
import { supabaseAdmin } from '@/config/supabase';

interface CacheEntry {
  payload: unknown;
  expiresAt: number;
}

const CACHE_TABLE = 'ai_generation_cache';

const globalStore = globalThis as typeof globalThis & {
  __tripTallyAICache?: Map<string, CacheEntry>;
};

function getMemoryStore(): Map<string, CacheEntry> {
  if (!globalStore.__tripTallyAICache) {
    globalStore.__tripTallyAICache = new Map<string, CacheEntry>();
  }
  return globalStore.__tripTallyAICache;
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value) ?? 'null';
  }

  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(',')}]`;
  }

  const source = value as Record<string, unknown>;
  const keys = Object.keys(source).sort();
  return `{${keys.map((key) => `${JSON.stringify(key)}:${stableStringify(source[key])}`).join(',')}}`;
}

export function createAICacheKey(kind: string, input: unknown): string {
  const hash = createHash('sha256').update(stableStringify(input)).digest('hex');
  return `${kind}:${hash}`;
}

function splitKind(key: string): string {
  return key.includes(':') ? key.slice(0, key.indexOf(':')) : key;
}

export async function getCachedGeneration<T>(key: string): Promise<T | null> {
  const memory = getMemoryStore().get(key);
  if (memory && memory.expiresAt > Date.now()) {
    return memory.payload as T;
  }
  if (memory) {
    getMemoryStore().delete(key);
  }

  try {
    const { data, error } = await supabaseAdmin
      .from(CACHE_TABLE)
      .select('payload')
      .eq('cache_key', key)
      .gt('expires_at', new Date().toISOString())
      .maybeSingle();

    if (!error && data?.payload != null) {
      return data.payload as T;
    }
  } catch {
    return null;
  }

  return null;
}

export async function setCachedGeneration<T>(
  key: string,
  payload: T,
  ttlSeconds = 3600
): Promise<void> {
  const expiresAt = Date.now() + Math.max(1, ttlSeconds) * 1000;
  const store = getMemoryStore();
  store.set(key, { payload, expiresAt });
  if (store.size > 500) {
    const oldest = store.keys().next().value;
    if (oldest) store.delete(oldest);
  }

  try {
    await supabaseAdmin.from(CACHE_TABLE).upsert(
      {
        cache_key: key,
        kind: splitKind(key),
        payload,
        expires_at: new Date(expiresAt).toISOString(),
        created_at: new Date().toISOString(),
      },
      { onConflict: 'cache_key' }
    );
  } catch {
    return;
  }
}

export async function deleteCachedGeneration(key: string): Promise<void> {
  getMemoryStore().delete(key);
  try {
    await supabaseAdmin.from(CACHE_TABLE).delete().eq('cache_key', key);
  } catch {
    return;
  }
}
