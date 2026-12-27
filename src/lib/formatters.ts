/**
 * Currency, financial integer math, URL sanitization, and Lagos timezone utilities.
 */

export function formatNgn(amountNgn: number): string {
  const safe = Number.isFinite(amountNgn) ? Math.round(amountNgn) : 0;
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(safe);
}

/**
 * Computes platform commission and net provider earnings using integer kobo math
 * to eliminate IEEE-754 floating-point drift.
 */
export function calculateCommission(
  grossAmountNgn: number,
  commissionPercent: number
): {
  grossAmountNgn: number;
  commissionPercent: number;
  commissionNgn: number;
  providerNetNgn: number;
} {
  const safeGross = Math.max(0, Math.round(grossAmountNgn));
  const safePercent = Math.min(50, Math.max(0, Math.round(commissionPercent)));
  const grossKobo = safeGross * 100;
  const commissionKobo = Math.round((grossKobo * safePercent) / 100);
  const netKobo = grossKobo - commissionKobo;

  return {
    grossAmountNgn: safeGross,
    commissionPercent: safePercent,
    commissionNgn: Math.round(commissionKobo / 100),
    providerNetNgn: Math.round(netKobo / 100),
  };
}

export function sanitizeExternalUrl(url: string | undefined | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function sanitizeSafeImageSrc(src: string | undefined | null): string {
  if (!src) return '';
  const trimmed = src.trim();
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return trimmed;
  }
  return sanitizeExternalUrl(trimmed);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 140);
}

export function generateSafeId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'id';
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  return `${cleanPrefix}_${rand}`;
}

export function formatLagosDate(value: unknown): string {
  if (!value) return '—';
  let date: Date | null = null;
  if (value instanceof Date) {
    date = value;
  } else if (typeof value === 'string' || typeof value === 'number') {
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) date = d;
  } else if (
    typeof value === 'object' &&
    value !== null &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    date = (value as { toDate: () => Date }).toDate();
  }
  if (!date) return '—';
  return new Intl.DateTimeFormat('en-NG', {
    timeZone: 'Africa/Lagos',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function todayIsoLagos(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Lagos',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function addDaysIso(baseIso: string, days: number): string {
  const d = new Date(`${baseIso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + Math.max(1, Math.round(days)));
  return d.toISOString().slice(0, 10);
}
