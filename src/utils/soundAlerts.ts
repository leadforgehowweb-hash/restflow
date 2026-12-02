let sharedAudioCtx: AudioContext | null = null;
let unlockBound = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

export function bindAudioUnlockListener() {
  if (typeof window === 'undefined' || unlockBound) return;
  unlockBound = true;
  const unlock = () => {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => undefined);
    }
  };
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
}

export type ChimeKind = 'order' | 'urgent' | 'ready' | 'message' | 'stock';

export function playAlertChime(kind: ChimeKind, enabled = true) {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => undefined);
    }
    const now = ctx.currentTime;
    const playTone = (freq: number, startOffset: number, duration: number, type: OscillatorType = 'triangle', vol = 0.12) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.linearRampToValueAtTime(vol, now + startOffset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    if (kind === 'order') {
      // Bright uplifting 3-note chime for incoming Mobile Order
      playTone(587.33, 0, 0.16, 'triangle', 0.14);
      playTone(783.99, 0.12, 0.18, 'triangle', 0.14);
      playTone(1046.5, 0.24, 0.28, 'triangle', 0.15);
    } else if (kind === 'urgent') {
      // Distinct double-ring for Waiter Call
      playTone(880, 0, 0.16, 'sine', 0.14);
      playTone(987.77, 0.18, 0.16, 'sine', 0.14);
      playTone(880, 0.4, 0.18, 'sine', 0.14);
    } else if (kind === 'ready') {
      // Kitchen bell chime
      playTone(659.25, 0, 0.18, 'sine', 0.13);
      playTone(987.77, 0.14, 0.3, 'sine', 0.14);
    } else if (kind === 'message') {
      // Personal message chime
      playTone(523.25, 0, 0.14, 'sine', 0.13);
      playTone(783.99, 0.11, 0.24, 'sine', 0.14);
    } else {
      // Low stock alert
      playTone(740, 0, 0.13, 'sine', 0.09);
      playTone(587, 0.12, 0.2, 'sine', 0.09);
    }
  } catch {
    // ignore browser audio restrictions
  }
}

export function getBrowserNotificationStatus(): 'default' | 'granted' | 'denied' | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<
  'default' | 'granted' | 'denied' | 'unsupported'
> {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function sendBrowserNotification(title: string, body: string, tag?: string) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;
  try {
    const n = new Notification(title, {
      body,
      tag,
      icon: '/logohowweb.webp',
    });
    window.setTimeout(() => n.close(), 7000);
  } catch {
    // ignore environments where Notification constructor is restricted
  }
}
