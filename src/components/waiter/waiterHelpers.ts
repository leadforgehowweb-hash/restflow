export function parseScannedTableId(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    if (trimmed.includes('table=')) {
      const url = new URL(trimmed.startsWith('http') ? trimmed : `https://x.local/${trimmed}`);
      const param = url.searchParams.get('table');
      if (param) return param.toUpperCase();
    }
  } catch {
    // ignore URL parse error
  }
  const matchT = trimmed.match(/\bT(\d{1,3})\b/i);
  if (matchT) return `T${Number(matchT[1])}`;
  const numOnly = trimmed.match(/^\d{1,3}$/);
  if (numOnly) return `T${Number(numOnly[0])}`;
  return null;
}
