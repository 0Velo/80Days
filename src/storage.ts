import type { AppState, Cfg, DayRecord, Stats, Todo } from './types';
import { addDays, diffDays, num, uid } from './format';

/** 기존 정적 앱과 반드시 같은 키를 쓴다 (저장 데이터 보존) */
export const KEY = 'd80.ledger.v2';
export const KEY_V1 = 'd80.ledger.v1';

export const DEF: Cfg = {
  goal: 3200000,
  days: 80,
  start: '2026-11-27',
  enlist: '2027-02-15',
  bank: 0,
  savings: 0,
  auto: true,
  presets: ['히팅 출근', '배달 뛰기', '번 돈 반 저축하기'],
};

export function blank(): DayRecord {
  return {
    baemin: 0,
    coupang: 0,
    hitting: 0,
    etc: 0,
    spent: 0,
    memo: '',
    save: 0,
    deliveries: 0,
    hours: '',
    cHitting: false,
    cDelivery: false,
    cHalfSave: false,
  };
}

export function incOf(r: DayRecord): number {
  return num(r.baemin) + num(r.coupang) + num(r.hitting) + num(r.etc);
}

export function isRecorded(r: DayRecord | undefined | null): boolean {
  if (!r) return false;
  return (
    incOf(r) > 0 ||
    num(r.spent) > 0 ||
    num(r.save) > 0 ||
    num(r.deliveries) > 0 ||
    (r.hours || '').length > 0 ||
    !!r.cHitting ||
    !!r.cDelivery ||
    !!r.cHalfSave
  );
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export function normRec(r: any): DayRecord {
  const b = blank();
  b.baemin = Math.max(0, num(r.baemin));
  b.coupang = Math.max(0, num(r.coupang));
  b.hitting = Math.max(0, num(r.hitting));
  b.etc = Math.max(0, num(r.etc));
  b.spent = Math.max(0, num(r.spent));
  b.save = Math.max(0, num(r.save));
  b.deliveries = Math.max(0, num(r.deliveries));
  b.memo = String(r.memo || '').slice(0, 40);
  b.hours = String(r.hours || '').slice(0, 20);
  b.cHitting = !!r.cHitting;
  b.cDelivery = !!r.cDelivery;
  b.cHalfSave = !!r.cHalfSave;
  return b;
}

export function normCfg(c: any): Cfg {
  c = c || {};
  return {
    goal: Math.max(0, num(c.goal) || DEF.goal),
    days: Math.min(400, Math.max(1, num(c.days) || DEF.days)),
    start: /^\d{4}-\d{2}-\d{2}$/.test(c.start || '') ? c.start : DEF.start,
    enlist: /^\d{4}-\d{2}-\d{2}$/.test(c.enlist || '') ? c.enlist : DEF.enlist,
    bank: num(c.bank),
    savings: num(c.savings),
    auto: c.auto !== false,
    presets:
      Array.isArray(c.presets) && c.presets.length
        ? c.presets.map((t: unknown) => String(t).slice(0, 40))
        : DEF.presets.slice(),
  };
}

export function freshState(): AppState {
  const s: AppState = { v: 2, cfg: normCfg(DEF), days: {}, todos: {} };
  // Day 1 기본값: 배민 4,000원 · 배달 2건 · 19:30~20:00
  const d = blank();
  d.baemin = 4000;
  d.deliveries = 2;
  d.hours = '19:30~20:00';
  d.spent = 0;
  d.cDelivery = true;
  s.days[1] = d;
  return s;
}

export function cloneState(s: AppState): AppState {
  return {
    v: 2,
    cfg: { ...s.cfg, presets: s.cfg.presets.slice() },
    days: { ...s.days },
    todos: { ...s.todos },
  };
}

export function persist(s: AppState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* 저장 실패는 기존 앱과 동일하게 무시 */
  }
}

export function loadState(): AppState {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    /* private mode 등 */
  }
  if (raw) {
    try {
      const s = JSON.parse(raw);
      if (s && s.days) {
        const days: Record<number, DayRecord> = {};
        Object.keys(s.days).forEach((k) => {
          const n = parseInt(k, 10);
          if (n >= 1 && s.days[k]) days[n] = normRec(s.days[k]);
        });
        const todos: Record<string, Todo[]> = {};
        if (s.todos && typeof s.todos === 'object') {
          Object.keys(s.todos).forEach((d) => {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !Array.isArray(s.todos[d])) return;
            todos[d] = s.todos[d]
              .filter((t: any) => t && typeof t === 'object')
              .map((t: any) => ({
                id: String(t.id || uid()),
                t: String(t.t || '').slice(0, 40),
                done: !!t.done,
              }))
              .filter((t: Todo) => t.t);
          });
        }
        return { v: 2, cfg: normCfg(s.cfg), days, todos };
      }
    } catch {
      /* 깨진 데이터는 무시하고 아래로 */
    }
  }

  // v1 → v2 마이그레이션
  let old: string | null = null;
  try {
    old = localStorage.getItem(KEY_V1);
  } catch {
    old = null;
  }
  if (old) {
    try {
      const o = JSON.parse(old);
      if (o && o.days) {
        const st = freshState();
        st.days = {};
        Object.keys(o.days).forEach((k) => {
          const n = parseInt(k, 10);
          if (n >= 1 && o.days[k]) st.days[n] = normRec(o.days[k]);
        });
        if (!Object.keys(st.days).length) {
          const d = blank();
          d.baemin = 4000;
          d.deliveries = 2;
          d.hours = '19:30~20:00';
          d.cDelivery = true;
          st.days[1] = d;
        }
        persist(st);
        return st;
      }
    } catch {
      /* 무시 */
    }
  }

  const s = freshState();
  persist(s);
  return s;
}

export function compute(state: AppState): Stats {
  let inc = 0;
  let spent = 0;
  let saveSum = 0;
  let rec = 0;
  const N = state.cfg.days;
  for (let n = 1; n <= N; n++) {
    const r = state.days[n];
    if (!r || !isRecorded(r)) continue;
    rec++;
    inc += incOf(r);
    spent += num(r.spent);
    saveSum += num(r.save);
  }
  const net = inc - spent;
  const dBank = net - saveSum;
  const dSave = saveSum;
  const bank = state.cfg.bank + (state.cfg.auto ? dBank : 0);
  const savings = state.cfg.savings + (state.cfg.auto ? dSave : 0);
  return {
    inc,
    spent,
    net,
    save: saveSum,
    rec,
    bank,
    savings,
    total: bank + savings,
    dBank,
    dSave,
  };
}

/* ---------- 날짜 <-> Day 번호 ---------- */
export function dayDate(cfg: Cfg, n: number): string {
  return addDays(cfg.start, n - 1);
}

export function todayDay(cfg: Cfg, today: string): number {
  return diffDays(cfg.start, today) + 1;
}

export function clampDay(cfg: Cfg, n: number): number {
  return Math.min(cfg.days, Math.max(1, n));
}

/* ---------- 오늘의 할 일 (날짜별) ---------- */
export function seedTodos(s: AppState, date: string): Todo[] {
  const list = s.todos[date];
  if (!list) {
    s.todos[date] = s.cfg.presets.map((t) => ({ id: uid(), t, done: false }));
    return s.todos[date];
  }
  return list;
}

export function todosOn(s: AppState, date: string): Todo[] {
  return s.todos[date] || [];
}

export function todoStats(s: AppState, date: string): { done: number; total: number } {
  const list = todosOn(s, date);
  let done = 0;
  list.forEach((t) => {
    if (t.done) done++;
  });
  return { done, total: list.length };
}

export function metaOf(r: DayRecord): string {
  const m: string[] = [];
  if (num(r.deliveries) > 0) m.push('배달 ' + num(r.deliveries) + '건');
  if (r.hours) m.push(r.hours);
  if (r.memo) m.push(r.memo);
  if (num(r.save) > 0) m.push('적금 ' + Math.round(num(r.save)).toLocaleString('ko-KR'));
  return m.join(' · ') || '기록';
}
