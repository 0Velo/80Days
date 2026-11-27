import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import type { AppCtx, AppState, Cfg, DayRecord, Todo } from '../types';
import { compute, isRecorded, normCfg, normRec } from '../storage';
import { kstToday, uid, won } from '../format';
import MoneyInput from './MoneyInput';

function backupObj(state: AppState) {
  const days: Record<number, DayRecord> = {};
  for (let n = 1; n <= state.cfg.days; n++) {
    if (state.days[n] && isRecorded(state.days[n])) days[n] = state.days[n];
  }
  return {
    app: '80days',
    v: 2,
    exportedAt: new Date().toISOString(),
    cfg: state.cfg,
    days,
    todos: state.todos,
  };
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function applyBackup(
  obj: any,
): { cfg: Cfg; days: Record<number, DayRecord>; todos: Record<string, Todo[]>; count: number } {
  if (!obj || typeof obj !== 'object') throw new Error('bad');
  const src = obj.days && typeof obj.days === 'object' ? obj.days : null;
  if (!src) throw new Error('bad');
  const days: Record<number, DayRecord> = {};
  let count = 0;
  Object.keys(src).forEach((k) => {
    const n = parseInt(k, 10);
    if (!(n >= 1)) return;
    const rec = src[k];
    if (!rec || typeof rec !== 'object') return;
    const nr = normRec(rec);
    if (isRecorded(nr)) {
      days[n] = nr;
      count++;
    }
  });
  const todos: Record<string, Todo[]> = {};
  if (obj.todos && typeof obj.todos === 'object') {
    Object.keys(obj.todos).forEach((d) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !Array.isArray(obj.todos[d])) return;
      todos[d] = obj.todos[d]
        .map((t: any) => ({ id: String(t.id || uid()), t: String(t.t || '').slice(0, 40), done: !!t.done }))
        .filter((t: Todo) => t.t);
    });
  }
  return { cfg: normCfg(obj.cfg), days, todos, count };
}

export default function SettingsTab({ ctx }: { ctx: AppCtx }) {
  const { state, stats: c } = ctx;
  const cfg = state.cfg;

  const daysRef = useRef<HTMLInputElement>(null);
  const [daysText, setDaysText] = useState(String(cfg.days));
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (document.activeElement !== daysRef.current) setDaysText(String(cfg.days));
  }, [cfg.days]);

  function doToast(msg: string) {
    ctx.toast(msg);
  }

  function fallbackCopy(txt: string) {
    const ta = document.createElement('textarea');
    ta.value = txt;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, txt.length);
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    document.body.removeChild(ta);
    doToast(ok ? '백업 JSON을 복사했어요' : '복사가 막혔어요. 파일 저장을 써 주세요');
  }

  function saveFile() {
    try {
      const blob = new Blob([JSON.stringify(backupObj(state), null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = '80days-' + kstToday().replace(/-/g, '') + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      doToast('백업 파일을 저장했어요');
    } catch {
      doToast('저장이 막혔어요');
    }
  }

  function copyJson() {
    const txt = JSON.stringify(backupObj(state));
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(
        () => doToast('백업 JSON을 복사했어요'),
        () => fallbackCopy(txt),
      );
    } else fallbackCopy(txt);
  }

  function onFile(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const fr = new FileReader();
    fr.onload = () => {
      let res: ReturnType<typeof applyBackup> | null = null;
      try {
        res = applyBackup(JSON.parse(String(fr.result)));
      } catch {
        doToast('백업 파일을 읽을 수 없어요');
        return;
      }
      if (!res || !res.count) {
        doToast('복원할 기록이 없어요');
        return;
      }
      if (
        !confirm(
          '지금 기록 ' + compute(state).rec + '일을 백업 파일의 ' + res.count + '일로 바꿀까요?\n되돌릴 수 없어요.',
        )
      )
        return;
      const next = { cfg: res.cfg, days: res.days, todos: res.todos };
      ctx.mutate((s) => {
        s.cfg = { ...next.cfg, presets: next.cfg.presets.slice() };
        s.days = next.days;
        s.todos = next.todos;
      });
      doToast('백업에서 ' + res.count + '일을 복원했어요');
    };
    fr.onerror = () => doToast('파일을 읽지 못했어요');
    fr.readAsText(f);
  }

  return (
    <>
      <div className="hd">
        <div className="brand">
          <i />
          설정
        </div>
      </div>

      <div className="sec-head">
        <h2>자산</h2>
        <span className="k">총 {won(c.total)}</span>
      </div>
      <div className="card rows">
        <div className="r">
          <span>통장 잔고</span>
          <MoneyInput
            value={c.bank}
            onChange={(v) => {
              ctx.mutate((s) => {
                const cs = compute(s);
                s.cfg.bank = v - (s.cfg.auto ? cs.dBank : 0);
              });
            }}
          />
        </div>
        <div className="r">
          <span>적금 잔고</span>
          <MoneyInput
            value={c.savings}
            onChange={(v) => {
              ctx.mutate((s) => {
                const cs = compute(s);
                s.cfg.savings = v - (s.cfg.auto ? cs.dSave : 0);
              });
            }}
          />
        </div>
        <div className="r">
          <span>기록을 잔고에 반영</span>
          <button
            className="sw"
            role="switch"
            aria-checked={cfg.auto}
            onClick={() => {
              ctx.mutate((s) => {
                const cs = compute(s);
                const bank = cs.bank;
                const sav = cs.savings;
                s.cfg.auto = !s.cfg.auto;
                s.cfg.bank = bank - (s.cfg.auto ? cs.dBank : 0);
                s.cfg.savings = sav - (s.cfg.auto ? cs.dSave : 0);
              });
            }}
          >
            <i />
          </button>
        </div>
      </div>
      <p className="hint" style={{ textAlign: 'left', margin: '8px 4px 0' }}>
        켜면 장부의 번 돈·쓴 돈·적금 이체가 통장/적금 잔고에 바로 더해집니다.
      </p>

      <div className="sec-head">
        <h2>챌린지</h2>
      </div>
      <div className="card rows">
        <div className="r">
          <span>목표 금액</span>
          <MoneyInput
            value={cfg.goal}
            placeholder=""
            onChange={(v) => {
              ctx.mutate((s) => {
                s.cfg.goal = Math.max(0, v);
              });
            }}
          />
        </div>
        <div className="r">
          <span>목표 일수</span>
          <label className="amt">
            <input
              ref={daysRef}
              inputMode="numeric"
              autoComplete="off"
              value={daysText}
              onChange={(e) => {
                const raw = e.target.value.replace(/[^\d]/g, '').slice(0, 3);
                setDaysText(raw);
                const v = parseInt(raw, 10);
                if (!v || v < 1) return;
                ctx.mutate((s) => {
                  s.cfg.days = Math.min(400, v);
                });
              }}
              onBlur={() => setDaysText(String(cfg.days))}
            />
            <em>일</em>
          </label>
        </div>
        <div className="r">
          <span>시작일</span>
          <input
            className="date"
            type="date"
            value={cfg.start}
            onChange={(e) => {
              const v = e.target.value;
              if (!v) return;
              ctx.mutate((s) => {
                s.cfg.start = v;
              });
            }}
          />
        </div>
        <div className="r">
          <span>입대일</span>
          <input
            className="date"
            type="date"
            value={cfg.enlist}
            onChange={(e) => {
              const v = e.target.value;
              if (!v) return;
              ctx.mutate((s) => {
                s.cfg.enlist = v;
              });
            }}
          />
        </div>
      </div>

      <div className="sec-head">
        <h2>백업</h2>
        <span className="k">JSON</span>
      </div>
      <div className="card rows">
        <button className="r tap" onClick={saveFile}>
          <span>파일로 저장</span>
          <span className="chev">›</span>
        </button>
        <button className="r tap" onClick={copyJson}>
          <span>클립보드로 복사</span>
          <span className="chev">›</span>
        </button>
        <button className="r tap" onClick={() => fileRef.current && fileRef.current.click()}>
          <span>백업에서 복원</span>
          <span className="chev">›</span>
        </button>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={onFile}
      />

      <p className="hint">
        기록은 이 기기 브라우저에만 저장됩니다.
        <br />
        기기를 바꾸기 전에 백업하세요.
      </p>
    </>
  );
}
