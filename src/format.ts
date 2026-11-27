export const WD = ['일', '월', '화', '수', '목', '금', '토'];

export function parseISO(s: string): Date {
  const p = String(s).split('-');
  return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
}

export function isoOf(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function addDays(s: string, n: number): string {
  const d = parseISO(s);
  d.setUTCDate(d.getUTCDate() + n);
  return isoOf(d);
}

export function diffDays(a: string, b: string): number {
  return Math.round((parseISO(b).getTime() - parseISO(a).getTime()) / 86400000);
}

const kstFmt = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** 한국 시간 기준 오늘 (YYYY-MM-DD) */
export function kstToday(): string {
  const o: Record<string, string> = {};
  kstFmt.formatToParts(new Date()).forEach((p) => {
    o[p.type] = p.value;
  });
  return `${o.year}-${o.month}-${o.day}`;
}

export function pad2(v: number): string {
  return (v < 10 ? '0' : '') + v;
}

/** 11.27 (금) */
export function mmdd(dateStr: string): string {
  const d = parseISO(dateStr);
  return `${pad2(d.getUTCMonth() + 1)}.${pad2(d.getUTCDate())} (${WD[d.getUTCDay()]})`;
}

export function dotted(dateStr: string): string {
  return `${dateStr.slice(0, 4)}.${dateStr.slice(5, 7)}.${dateStr.slice(8, 10)}`;
}

export function fmt(n: number): string {
  return Math.round(n).toLocaleString('ko-KR');
}

export function won(n: number): string {
  return fmt(n) + '원';
}

export function sgn(n: number): string {
  return (n < 0 ? '-' : '') + fmt(Math.abs(n)) + '원';
}

export function num(v: unknown): number {
  if (typeof v === 'number') return isFinite(v) ? Math.round(v) : 0;
  const s = String(v == null ? '' : v).replace(/[^\d.-]/g, '');
  const n = parseFloat(s);
  return isFinite(n) ? Math.round(n) : 0;
}

export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/** 입력 중 금액 표시용: 4,000 (0 이면 빈 문자열) */
export function moneyStr(v: number): string {
  const n = num(v);
  return n ? n.toLocaleString('ko-KR') : '';
}
