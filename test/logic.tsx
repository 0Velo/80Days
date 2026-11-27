import './setup';
import * as React from 'react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import App from '../src/App';
import { kstToday, mmdd, addDays } from '../src/format';

const KEY = 'd80.ledger.v2';
const KEY_V1 = 'd80.ledger.v1';

let fails = 0;
function check(name: string, cond: boolean, extra?: unknown) {
  if (cond) console.log('  ✓ ' + name);
  else {
    fails++;
    console.log('  ✗ ' + name + (extra !== undefined ? '  → ' + JSON.stringify(extra) : ''));
  }
}
function q<T extends Element = HTMLElement>(sel: string): T | null {
  return document.querySelector(sel) as T | null;
}
function all(sel: string): HTMLElement[] {
  return Array.from(document.querySelectorAll(sel)) as HTMLElement[];
}
function txt(el: Element | null): string {
  return (el?.textContent || '').replace(/\s+/g, ' ').trim();
}
function click(el: Element | null) {
  if (!el) throw new Error('click 대상 없음');
  act(() => {
    (el as HTMLElement).click();
  });
}
function typeIn(el: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!;
  act(() => {
    setter.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
}
function rowByLabel(label: string, scope = document): HTMLElement {
  for (const r of Array.from(scope.querySelectorAll('.r')) as HTMLElement[]) {
    const span = r.querySelector(':scope > span');
    if (span && txt(span).startsWith(label)) return r;
  }
  throw new Error('행 없음: ' + label);
}
function fieldByLabel(label: string, scope = document): HTMLInputElement {
  const inp = rowByLabel(label, scope).querySelector('input') as HTMLInputElement | null;
  if (!inp) throw new Error('입력 없음: ' + label);
  return inp;
}
function store() {
  const raw = localStorage.getItem(KEY);
  return raw ? JSON.parse(raw) : null;
}

async function mount(): Promise<{ root: Root; el: HTMLElement }> {
  const el = document.createElement('div');
  document.body.appendChild(el);
  const root = createRoot(el);
  await act(async () => {
    root.render(<App />);
  });
  return { root, el };
}
async function unmount(m: { root: Root; el: HTMLElement }) {
  await act(async () => {
    m.root.unmount();
  });
  m.el.remove();
}

const today = kstToday();

async function main() {
  console.log('\n[ A ] 신규 사용자 — Day 1 기본값(배민 4,000원 · 배달 2건 · 19:30~20:00)');
  localStorage.clear();
  let m = await mount();
  check('홈 총 보유 자산 4,000원', txt(q('.hero-amt')) === '4,000원', txt(q('.hero-amt')));
  check('통장/적금 4,000원 · 0원', txt(all('.hero-cols .v')[0]) === '4,000원' && txt(all('.hero-cols .v')[1]) === '0원');
  check('누적 순수익 4,000원', txt(q('.g-amt')) === '4,000원', txt(q('.g-amt')));
  check('달성률 0.1%', txt(q('.g-pct')) === '0.1%', txt(q('.g-pct')));
  check('Day 2 / 80', txt(q('.g-bot span')) === 'Day 2 / 80', txt(q('.g-bot span')));
  check('목표까지 3,196,000원', txt(all('.g-bot span')[1]) === '목표까지 3,196,000원', txt(all('.g-bot span')[1]));

  const s1 = store();
  check('저장 키 d80.ledger.v2 / v:2', !!s1 && s1.v === 2);
  check('Day 1 기본값 baemin 4000', s1?.days?.['1']?.baemin === 4000, s1?.days?.['1']);
  check('Day 1 deliveries 2 · hours 19:30~20:00 · cDelivery true',
    s1?.days?.['1']?.deliveries === 2 && s1?.days?.['1']?.hours === '19:30~20:00' && s1?.days?.['1']?.cDelivery === true);
  check('cfg 기본값 goal 3200000 / days 80 / start 2026-11-27 / enlist 2027-02-15',
    s1?.cfg?.goal === 3200000 && s1?.cfg?.days === 80 && s1?.cfg?.start === '2026-11-27' && s1?.cfg?.enlist === '2027-02-15');
  check('오늘 할 일 프리셋 3개 자동 생성',
    Array.isArray(s1?.todos?.[today]) && s1.todos[today].length === 3, s1?.todos?.[today]);

  console.log('\n[ B ] 기록 시트 — 오늘 입력 · 반 저축 · 즉시 반영');
  const openBtn = q('.btn-primary') as HTMLElement;
  check('버튼 라벨 "오늘 기록하기"', txt(openBtn) === '오늘 기록하기', txt(openBtn));
  click(openBtn);
  check('시트 열림', !!q('.sheet.on'));
  check('시트 날짜 Day 2 ' + mmdd(addDays('2026-11-27', 1)), txt(q('.sheet .sh-date')) === 'Day 2' + mmdd(addDays('2026-11-27', 1)), txt(q('.sheet .sh-date')));

  typeIn(fieldByLabel('배민', q('.sheet') as HTMLElement), '10000');
  check('시트 배민 표시 10,000', fieldByLabel('배민', q('.sheet') as HTMLElement).value === '10,000', fieldByLabel('배민', q('.sheet') as HTMLElement).value);
  check('수입 합계 10,000원', txt(q('.sheet .sh-title span')) === '10,000원', txt(q('.sheet .sh-title span')));
  check('시트 순수익 10,000원', txt(q('.sheet-foot b')) === '10,000원', txt(q('.sheet-foot b')));
  check('반 저축 권장 5,000원', txt(all('.sheet-foot b')[1]) === '5,000원', txt(all('.sheet-foot b')[1]));
  check('반 저축 chip 5,000원', txt(q('.sheet .chip')) === '반 저축 5,000원 넣기', txt(q('.sheet .chip')));
  check('기록 즉시 저장(Day 2 baemin 10000)', store()?.days?.['2']?.baemin === 10000, store()?.days?.['2']);

  click(q('.sheet .chip'));
  check('반 저축 넣기 → 적금 5,000', store()?.days?.['2']?.save === 5000, store()?.days?.['2']?.save);

  const memo = fieldByLabel('메모', q('.sheet') as HTMLElement);
  typeIn(memo, '식비 8,000');
  check('메모 저장', store()?.days?.['2']?.memo === '식비 8,000', store()?.days?.['2']?.memo);

  const deliv = fieldByLabel('배달 건수', q('.sheet') as HTMLElement);
  typeIn(deliv, '3');
  check('배달 건수 3', store()?.days?.['2']?.deliveries === 3, store()?.days?.['2']?.deliveries);

  const halfSwitch = rowByLabel('반 저축함', q('.sheet') as HTMLElement).querySelector('button.sw') as HTMLElement;
  click(halfSwitch);
  check('반 저축함 스위치 on', halfSwitch.getAttribute('aria-checked') === 'true');

  // 이전 날 이동 (Day 2 → Day 1) — Day 1 기본값이 시트에 채워짐
  click(q('.sheet .sh-nav'));
  check('시트 Day 1 이동', txt(q('.sheet .sh-date')).startsWith('Day 1'), txt(q('.sheet .sh-date')));
  check('Day 1 배민 4,000 표시', fieldByLabel('배민', q('.sheet') as HTMLElement).value === '4,000', fieldByLabel('배민', q('.sheet') as HTMLElement).value);
  check('Day 1 근무시간 19:30~20:00', fieldByLabel('근무 시간', q('.sheet') as HTMLElement).value === '19:30~20:00');
  click(all('.sheet .sh-nav')[1]); // 다음 날

  click(q('.sheet .sh-done'));
  check('시트 닫힘', !q('.sheet.on'));
  check('홈 총 자산 14,000원 (4,000 + 10,000)', txt(q('.hero-amt')) === '14,000원', txt(q('.hero-amt')));
  check('홈 통장 9,000원 (수입-적금이체 5,000)', txt(all('.hero-cols .v')[0]) === '9,000원', txt(all('.hero-cols .v')[0]));
  check('홈 적금 5,000원', txt(all('.hero-cols .v')[1]) === '5,000원', txt(all('.hero-cols .v')[1]));
  check('버튼 라벨 "오늘 기록 수정"', txt(q('.btn-primary')) === '오늘 기록 수정', txt(q('.btn-primary')));

  await unmount(m);

  console.log('\n[ C ] 새로고침 후 데이터 유지');
  m = await mount();
  check('재마운트 후 총 자산 14,000원', txt(q('.hero-amt')) === '14,000원', txt(q('.hero-amt')));
  check('재마운트 후 Day 2 값 유지', store()?.days?.['2']?.baemin === 10000 && store()?.days?.['2']?.memo === '식비 8,000');

  console.log('\n[ D ] 할 일 — 추가 · 체크 · 수정 · 삭제');
  click(q('.tb[data-tab="todo"]'));
  check('할 일 탭 pill 0/3', txt(q('.hd .pill')) === '0/3', txt(q('.hd .pill')));
  const addInput = q('.add input') as HTMLInputElement;
  typeIn(addInput, '테스트 할일');
  click(q('.add button'));
  check('할 일 추가 → 4개', all('.t').length === 4, all('.t').length);
  check('추가 즉시 저장', (store()?.todos?.[today] || []).some((t: { t: string }) => t.t === '테스트 할일'));

  const firstTick = all('.t')[0].querySelector('.tick') as HTMLElement;
  click(firstTick);
  check('체크 → pill 1/4', txt(q('.hd .pill')) === '1/4', txt(q('.hd .pill')));
  check('체크 저장', store()?.todos?.[today][0].done === true);

  click(all('.t')[3].querySelector('.t-txt') as HTMLElement);
  const editInput = q('.t-edit') as HTMLInputElement;
  check('글자 클릭 → 인라인 수정', !!editInput);
  typeIn(editInput, '수정된 할일');
  act(() => {
    editInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  });
  check('수정 저장', (store()?.todos?.[today] || []).some((t: { t: string }) => t.t === '수정된 할일'));

  click(all('.t')[3].querySelector('.t-del') as HTMLElement);
  check('삭제 → 3개', all('.t').length === 3, all('.t').length);

  console.log('\n[ E ] 설정 — 잔고 · 반영 스위치 · 목표/일수');
  click(q('.tb[data-tab="set"]'));
  const bank = fieldByLabel('통장 잔고');
  typeIn(bank, '500000');
  check('통장 잔고 500,000 저장(cfg.bank 491,000)', store()?.cfg?.bank === 491000, store()?.cfg?.bank);
  check('설정 총 자산 505,000원', txt(q('.sec-head .k')) === '총 505,000원', txt(q('.sec-head .k')));

  const autoSw = rowByLabel('기록을 잔고에 반영').querySelector('button.sw') as HTMLElement;
  check('스위치 기본 on', autoSw.getAttribute('aria-checked') === 'true');
  click(autoSw);
  check('스위치 off 저장', store()?.cfg?.auto === false);
  check('off 상태 잔고는 직접입력값 500,000 + 적금 5,000 유지', txt(q('.sec-head .k')) === '총 505,000원', txt(q('.sec-head .k')));
  click(rowByLabel('기록을 잔고에 반영').querySelector('button.sw') as HTMLElement);
  check('다시 on → 총 505,000원', txt(q('.sec-head .k')) === '총 505,000원', txt(q('.sec-head .k')));

  const goal = fieldByLabel('목표 금액');
  typeIn(goal, '5000000');
  check('목표 금액 5,000,000 저장', store()?.cfg?.goal === 5000000, store()?.cfg?.goal);
  const days = fieldByLabel('목표 일수');
  typeIn(days, '90');
  check('목표 일수 90 저장', store()?.cfg?.days === 90, store()?.cfg?.days);
  click(q('.tb[data-tab="home"]'));
  check('홈 Day 2 / 90 반영', txt(q('.g-bot span')) === 'Day 2 / 90', txt(q('.g-bot span')));

  await unmount(m);

  console.log('\n[ F ] 기존 저장 데이터 보존 (구버전 v2 페이로드)');
  localStorage.clear();
  const legacy = {
    v: 2,
    cfg: { goal: 7000000, days: 100, start: '2026-11-01', enlist: '2027-02-15', bank: 100000, savings: 50000, auto: true, presets: ['A', 'B'] },
    days: {
      '1': { baemin: 8000, coupang: 0, hitting: 0, etc: 0, spent: 2000, memo: '옛기록', save: 1000, deliveries: 3, hours: '20:00~21:00', cHitting: false, cDelivery: true, cHalfSave: true },
      '2': { baemin: 0, coupang: 5000, hitting: 0, etc: 0, spent: 0, memo: '', save: 0, deliveries: 0, hours: '', cHitting: false, cDelivery: false, cHalfSave: false },
      '3': { baemin: 0, coupang: 0, hitting: 12000, etc: 0, spent: 500, memo: '', save: 0, deliveries: 0, hours: '', cHitting: true, cDelivery: false, cHalfSave: false },
    },
    todos: { '2026-11-20': [{ id: 'x1', t: '옛 할일', done: true }], [today]: [{ id: 'y1', t: '오늘 할일', done: false }] },
  };
  localStorage.setItem(KEY, JSON.stringify(legacy));
  m = await mount();
  const s2 = store();
  check('cfg 보존 (goal/days/start/presets)',
    s2.cfg.goal === 7000000 && s2.cfg.days === 100 && s2.cfg.start === '2026-11-01' && s2.cfg.presets.join(',') === 'A,B');
  check('Day 1~3 기록 보존', s2.days['1'].baemin === 8000 && s2.days['2'].coupang === 5000 && s2.days['3'].hitting === 12000);
  check('Day 1 메모 보존', s2.days['1'].memo === '옛기록');
  check('옛 todos 보존', s2.todos['2026-11-20'][0].t === '옛 할일');
  check('누적 순수익 22,500원', txt(q('.g-amt')) === '22,500원', txt(q('.g-amt')));
  check('총 자산 = 통장 121,500 + 적금 51,000 = 172,500원', txt(q('.hero-amt')) === '172,500원', txt(q('.hero-amt')));

  // 편집 후에도 다른 날 데이터 유지
  click(q('.tb[data-tab="ledger"]'));
  const rows = all('.drow');
  check('장부 기록된 날 3일', rows.length === 3, rows.length);
  click(rows[0]);
  typeIn(fieldByLabel('배민', q('.sheet') as HTMLElement), '9000');
  click(q('.sheet .sh-done'));
  const s3 = store();
  check('Day 3 수정 저장', s3.days['3'].baemin === 9000, s3.days['3']);
  check('Day 1·2 그대로', s3.days['1'].baemin === 8000 && s3.days['2'].coupang === 5000);

  console.log('\n[ G ] v1 데이터 마이그레이션');
  await unmount(m);
  localStorage.clear();
  localStorage.setItem(KEY_V1, JSON.stringify({ days: { '1': { baemin: 3000, spent: 1000 } } }));
  m = await mount();
  const s4 = store();
  check('v1 → v2 이전', !!s4 && s4.v === 2 && s4.days['1'].baemin === 3000 && s4.days['1'].spent === 1000, s4);

  await unmount(m);

  console.log('\n[ I ] 백업 — 클립보드 복사 JSON · 파일에서 복원');
  await unmount(m);
  localStorage.clear();
  m = await mount();
  click(q('.tb[data-tab="set"]'));
  let copied = '';
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: (t: string) => { copied = t; return Promise.resolve(); } },
    configurable: true,
  });
  click(all('.rows .r.tap')[1]); // 클립보드로 복사
  await act(async () => {
    await new Promise((r) => setTimeout(r, 30));
  });
  const copiedObj = copied ? JSON.parse(copied) : null;
  check('백업 JSON 스키마 (app/v/cfg/days/todos)',
    copiedObj?.app === '80days' && copiedObj?.v === 2 && !!copiedObj?.cfg && !!copiedObj?.days && !!copiedObj?.todos,
    copiedObj && Object.keys(copiedObj));
  check('백업 JSON에 Day 1 기본값 포함', copiedObj?.days?.['1']?.baemin === 4000, copiedObj?.days?.['1']?.baemin);
  check('복사 토스트 표시', txt(q('.toast.on')) === '백업 JSON을 복사했어요', txt(q('.toast.on')));

  const backupPayload = {
    app: '80days',
    v: 2,
    cfg: { goal: 1000000, days: 50, start: '2026-12-01', enlist: '2027-02-15', bank: 20000, savings: 10000, auto: true, presets: ['P1'] },
    days: {
      '1': { baemin: 1000, coupang: 2000, hitting: 0, etc: 0, spent: 500, memo: '복원', save: 0, deliveries: 1, hours: '10:00~11:00', cHitting: false, cDelivery: true, cHalfSave: false },
      '2': { baemin: 3000, coupang: 0, hitting: 0, etc: 0, spent: 0, memo: '', save: 1000, deliveries: 0, hours: '', cHitting: false, cDelivery: false, cHalfSave: true },
    },
    todos: { '2026-12-01': [{ id: 'z1', t: '복원 할일', done: false }] },
  };
  const fileInput = q('input[type="file"]') as HTMLInputElement;
  const f = new (window as unknown as { File: typeof File }).File([JSON.stringify(backupPayload)], 'b.json', {
    type: 'application/json',
  });
  Object.defineProperty(fileInput, 'files', { value: [f], configurable: true });
  (window as unknown as { confirm: () => boolean }).confirm = () => true;
  await act(async () => {
    fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 80));
  });
  const s5 = store();
  check('복원 후 설정 교체 (goal 1,000,000 / days 50)', s5?.cfg?.goal === 1000000 && s5?.cfg?.days === 50, s5?.cfg);
  check('복원 후 기록 2일', Object.keys(s5?.days || {}).length === 2, Object.keys(s5?.days || {}));
  check('복원 후 todos 교체', s5?.todos?.['2026-12-01']?.[0]?.t === '복원 할일', s5?.todos);
  check('복원 토스트', txt(q('.toast.on')) === '백업에서 2일을 복원했어요', txt(q('.toast.on')));
  click(q('.tb[data-tab="home"]'));
  check('복원 후 홈 시작 전 표시 (시작까지 3일)', txt(q('.g-bot span')) === '시작까지 3일', txt(q('.g-bot span')));
  check('복원 후 총 자산 35,500원', txt(q('.hero-amt')) === '35,500원', txt(q('.hero-amt')));

  await unmount(m);

  const errs = ((globalThis as unknown as Record<string, unknown>).__errors as string[]) || [];
  console.log('\n[ H ] 오류 로그: ' + (errs.length ? JSON.stringify(errs) : '0건'));
  if (errs.length) fails += errs.length;

  console.log('\n' + (fails ? `실패 ${fails}건` : '전체 통과'));
  process.exit(fails ? 1 : 0);
}

main().catch((e) => {
  console.error('테스트 실행 오류', e);
  process.exit(1);
});
