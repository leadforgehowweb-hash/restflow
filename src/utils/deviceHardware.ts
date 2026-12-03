// Persistent physical-device hardware binding helper using IndexedDB + Web Crypto SHA-256
// Never uses localStorage or sessionStorage for hardware/security identifiers.

const DB_NAME = 'sg_hardware_keystore_v1';
const STORE_NAME = 'device_keys';
const SEED_RECORD_KEY = 'physical_device_seed_v1';

let cachedHardwareResult: { hardwareId: string; hardwareLabel: string } | null = null;
let pendingPromise: Promise<{ hardwareId: string; hardwareLabel: string }> | null = null;
let fallbackSessionSeed: string | null = null;

function generateRandomHex(byteLen = 16): string {
  const bytes = new Uint8Array(byteLen);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < byteLen; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function sha256FallbackHex(input: string): string {
  // Compact standard SHA-256 fallback for plain HTTP LAN Wi-Fi contexts where crypto.subtle is unavailable
  const rightRotate = (value: number, amount: number) =>
    (value >>> amount) | (value << (32 - amount));

  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let result = '';
  const words: number[] = [];
  const ascii = unescape(encodeURIComponent(input));
  const asciiBitLength = ascii.length * 8;

  const hash: number[] = [];
  const k: number[] = [];
  let primeCounter = 0;
  const isComposite: Record<number, boolean> = {};

  for (let candidate = 2; primeCounter < 64; candidate += 1) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) {
        isComposite[i] = true;
      }
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
      primeCounter += 1;
    }
  }

  let padded = `${ascii}\x80`;
  while ((padded.length % 64) - 56) padded += '\x00';
  for (let i = 0; i < padded.length; i += 1) {
    const j = padded.charCodeAt(i);
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;

  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);
    for (let i = 0; i < 64; i += 1) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];
      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i] | 0
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));

      hash.unshift((temp1 + temp2) | 0);
      hash[4] = (hash[4] + temp1) | 0;
      hash.pop();
    }
    for (let i = 0; i < 8; i += 1) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }

  for (let i = 0; i < 8; i += 1) {
    for (let j = 3; j + 1; j -= 1) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }
  return result;
}

async function digestSha256Hex(raw: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
    try {
      const data = new TextEncoder().encode(raw);
      const buf = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
    } catch {
      return sha256FallbackHex(raw);
    }
  }
  return sha256FallbackHex(raw);
}

async function getOrCreateIndexedDbSeed(): Promise<string> {
  if (typeof indexedDB === 'undefined') {
    if (!fallbackSessionSeed) fallbackSessionSeed = generateRandomHex(24);
    return fallbackSessionSeed;
  }
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        try {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          const os = tx.objectStore(STORE_NAME);
          const getReq = os.get(SEED_RECORD_KEY);
          getReq.onsuccess = () => {
            const existing = typeof getReq.result === 'string' ? getReq.result : '';
            if (existing && existing.length >= 16) {
              db.close();
              resolve(existing);
              return;
            }
            const fresh = generateRandomHex(24);
            const putReq = os.put(fresh, SEED_RECORD_KEY);
            putReq.onsuccess = () => {
              db.close();
              resolve(fresh);
            };
            putReq.onerror = () => {
              db.close();
              if (!fallbackSessionSeed) fallbackSessionSeed = fresh;
              resolve(fallbackSessionSeed);
            };
          };
          getReq.onerror = () => {
            db.close();
            if (!fallbackSessionSeed) fallbackSessionSeed = generateRandomHex(24);
            resolve(fallbackSessionSeed);
          };
        } catch {
          db.close();
          if (!fallbackSessionSeed) fallbackSessionSeed = generateRandomHex(24);
          resolve(fallbackSessionSeed);
        }
      };
      req.onerror = () => {
        if (!fallbackSessionSeed) fallbackSessionSeed = generateRandomHex(24);
        resolve(fallbackSessionSeed);
      };
    } catch {
      if (!fallbackSessionSeed) fallbackSessionSeed = generateRandomHex(24);
      resolve(fallbackSessionSeed);
    }
  });
}

export function getDevicePlatformLabel(): string {
  if (typeof navigator === 'undefined') return 'Mobile Device';
  const ua = navigator.userAgent || '';
  let os = 'Mobile';
  if (/android/i.test(ua)) os = 'Android Phone';
  else if (/iphone/i.test(ua)) os = 'iPhone';
  else if (/ipad/i.test(ua)) os = 'iPad';
  else if (/windows/i.test(ua)) os = 'Windows PC';
  else if (/macintosh|mac os/i.test(ua)) os = 'Mac';
  else if (/linux/i.test(ua)) os = 'Linux Device';

  const cores = navigator.hardwareConcurrency ? `${navigator.hardwareConcurrency}-Core` : '';
  const scr =
    typeof window !== 'undefined' && window.screen
      ? `${window.screen.width}x${window.screen.height}`
      : '';
  return [os, cores, scr].filter(Boolean).join(' · ');
}

export async function getHardwareSignature(): Promise<{
  hardwareId: string;
  hardwareLabel: string;
}> {
  if (cachedHardwareResult) return cachedHardwareResult;
  if (pendingPromise) return pendingPromise;

  pendingPromise = (async () => {
    const seed = await getOrCreateIndexedDbSeed();
    const platform = typeof navigator !== 'undefined' ? navigator.platform || '' : '';
    const cores = typeof navigator !== 'undefined' ? String(navigator.hardwareConcurrency || '') : '';
    const touch = typeof navigator !== 'undefined' ? String(navigator.maxTouchPoints || 0) : '0';
    const mem =
      typeof navigator !== 'undefined'
        ? String((navigator as { deviceMemory?: number }).deviceMemory || '')
        : '';
    const scr =
      typeof window !== 'undefined' && window.screen
        ? `${window.screen.width}x${window.screen.height}`
        : '';
    const tz =
      typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone || '' : '';

    const rawTraits = [seed, platform, cores, touch, mem, scr, tz].join('|');
    const hardwareId = await digestSha256Hex(rawTraits);
    const hardwareLabel = getDevicePlatformLabel();
    cachedHardwareResult = { hardwareId, hardwareLabel };
    pendingPromise = null;
    return cachedHardwareResult;
  })();

  return pendingPromise;
}
