const QR_BASE_KEY = 'websoln_qr_base_url_v1';

export function getStoredQrBaseUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    const saved = window.localStorage.getItem(QR_BASE_KEY);
    if (saved && saved.trim()) return saved.trim().replace(/\/+$/, '');
  } catch {
    // ignore
  }
  return window.location.origin;
}

export function setStoredQrBaseUrl(url: string): string {
  const cleaned = url.trim().replace(/\/+$/, '') || window.location.origin;
  try {
    window.localStorage.setItem(QR_BASE_KEY, cleaned);
  } catch {
    // ignore
  }
  return cleaned;
}

export function getSuggestedSharedUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const origin = window.location.origin;
  if (origin.includes('://ais-dev-')) {
    return origin.replace('://ais-dev-', '://ais-pre-');
  }
  return null;
}

export function buildTableGuestUrl(tableId: string, baseUrl?: string): string {
  const base = (baseUrl || getStoredQrBaseUrl()).replace(/\/+$/, '');
  return `${base}/?mode=guest&table=${encodeURIComponent(tableId)}`;
}
