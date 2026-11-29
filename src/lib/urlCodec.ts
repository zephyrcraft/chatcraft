import type { ChatThemeConfig } from '../types/theme';
import { isLikelyConfigObject, mergeWithDefaults } from './storage';

function bytesToUrlSafeBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function urlSafeBase64ToBytes(encoded: string): Uint8Array {
  if (!/^[A-Za-z0-9\-_]+$/.test(encoded)) {
    throw new Error('Malformed base64 characters');
  }
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (encoded.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function encodeConfigToHash(config: ChatThemeConfig): string {
  // Omit large local Base64 data URIs from shareable URL hash to keep links compact
  const shareable: ChatThemeConfig =
    config.layout.cardImageUrl && config.layout.cardImageUrl.startsWith('data:')
      ? {
          ...config,
          layout: {
            ...config.layout,
            cardImageEnabled: false,
            cardImageUrl: '',
          },
        }
      : config;
  const json = JSON.stringify(shareable);
  const bytes = new TextEncoder().encode(json);
  return `config=${bytesToUrlSafeBase64(bytes)}`;
}

const MAX_HASH_PAYLOAD_CHARS = 65_536; // 64 KB cap for URL hash payloads

export function decodeConfigFromHash(
  hash: string
): { ok: true; config: ChatThemeConfig } | { ok: false; error: string } {
  try {
    const cleaned = hash.replace(/^#/, '').trim();
    if (!cleaned.startsWith('config=')) {
      return { ok: false, error: 'No config parameter found in URL hash.' };
    }
    const payload = cleaned.slice('config='.length).trim();
    if (!payload) {
      return { ok: false, error: 'Empty config payload.' };
    }
    if (payload.length > MAX_HASH_PAYLOAD_CHARS) {
      return { ok: false, error: 'Shared theme URL payload exceeds maximum allowed size.' };
    }
    const bytes = urlSafeBase64ToBytes(payload);
    const json = new TextDecoder().decode(bytes);
    const parsed: unknown = JSON.parse(json);
    if (!isLikelyConfigObject(parsed)) {
      return { ok: false, error: 'Decoded payload is not a valid ChatCraft config.' };
    }
    return { ok: true, config: mergeWithDefaults(parsed) };
  } catch {
    return { ok: false, error: 'Could not decode shared theme URL.' };
  }
}

export function buildShareableUrl(config: ChatThemeConfig, baseUrl?: string): string {
  const originAndPath =
    baseUrl ?? `${window.location.origin}${window.location.pathname}${window.location.search}`;
  const cleanBase = originAndPath.split('#')[0];
  return `${cleanBase}#${encodeConfigToHash(config)}`;
}
