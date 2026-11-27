import type { AppCtx } from '../types';
import { clampDay, dayDate, incOf, isRecorded, metaOf, todoStats } from '../storage';
import { diffDays, fmt, mmdd, num, sgn, won } from '../format';
import TodoItem from './TodoItem';

export default function HomeTab({ ctx }: { ctx: AppCtx }) {
  const { state, stats: c, today } = ctx;
  const cfg = state.cfg;
  const N = cfg.days;

  const dday = diffDays(today, cfg.enlist);
  const ddayText = dday > 0 ? `D-${dday}` : dday === 0 ? 'D-DAY' : `D+${-dday}`;

  const pct = cfg.goal > 0 ? Math.max(0, (c.net / cfg.goal) * 100) : 0;
  const td = ctx.todayNo;
  const dayInfo = td < 1 ? `시작까지 ${1 - td}일` : td > N ? `Day ${N} 완료` : `Day ${td} / ${N}`;

  const recToday = state.days[clampDay(cfg, td)];
  const list = state.todos[today] || [];
  const st = todoStats(state, today);

  const recent: number[] = [];
  for (let n = N; n >= 1 && recent.length < 3; n--) {
    const r = state.days[n];
    if (r && isRecorded(r)) recent.push(n);
  }

  return (
    <>
      <div className="hd">
        <div className="brand">
          <i />
          80일 챌린지
        </div>
        <div className="pill">{ddayText}</div>
      </div>

      <div className="hero">
        <div className="hero-label">총 보유 자산</div>
        <div className="hero-amt">
          {fmt(c.total)}
          <span>원</span>
        </div>
        <div className="hero-line" />
        <div className="hero-cols">
          <div>
            <div className="k">통장</div>
            <div className="v">{won(c.bank)}</div>
          </div>
          <div>
            <div className="k">적금</div>
            <div className="v">{won(c.savings)}</div>
          </div>
        </div>
      </div>

      <div className="card goal">
        <div className="g-top">
          <div>
            <div className="k">누적 순수익</div>
            <div className="g-amt">{sgn(c.net)}</div>
          </div>
          <div className="g-pct">{pct.toFixed(1)}%</div>
        </div>
        <div className="bar">
          <i style={{ width: Math.min(100, pct).toFixed(2) + '%' }} />
        </div>
        <div className="g-bot">
          <span>{dayInfo}</span>
          <span>{c.net >= cfg.goal ? '목표 달성' : '목표까지 ' + won(cfg.goal - c.net)}</span>
        </div>
      </div>

      <button className="btn-primary" onClick={() => ctx.openSheet(clampDay(cfg, td))}>
        {recToday && isRecorded(recToday) ? '오늘 기록 수정' : '오늘 기록하기'}
      </button>

      <div className="grid">
        <div className="stat">
          <div className="k">총 번 돈</div>
          <div className="v mint">{won(c.inc)}</div>
        </div>
        <div className="stat">
          <div className="k">총 쓴 돈</div>
          <div className="v red">{won(c.spent)}</div>
        </div>
        <div className="stat">
          <div className="k">순수익</div>
          <div className="v">{sgn(c.net)}</div>
        </div>
        <div className="stat">
          <div className="k">적금 이체</div>
          <div className="v">{won(c.save)}</div>
        </div>
      </div>

      <div className="sec-head">
        <h2>
          오늘 할 일 <b>{st.done + '/' + st.total}</b>
        </h2>
        <button className="link" onClick={() => ctx.go('todo')}>
          전체
        </button>
      </div>
      <div className="card list-card">
        {list.length ? (
          list.slice(0, 4).map((t) => (
            <TodoItem
              key={t.id}
              todo={t}
              onToggle={() => ctx.toggleTodo(today, t.id)}
              onDelete={() => ctx.deleteTodo(today, t.id)}
              onRename={(v) => ctx.renameTodo(today, t.id, v)}
            />
          ))
        ) : (
          <div className="empty">오늘 할 일이 없어요</div>
        )}
      </div>

      <div className="sec-head">
        <h2>최근 기록</h2>
        <button className="link" onClick={() => ctx.go('ledger')}>
          장부
        </button>
      </div>
      <div className="card list-card">
        {recent.length ? (
          recent.map((n) => {
            const r = state.days[n];
            const net = incOf(r) - num(r.spent);
            return (
              <button key={n} className="drow" data-day={n} onClick={() => ctx.openSheet(n)}>
                <div className="dl">
                  <div className="dt">
                    Day {n}
                    <span className="dd">{mmdd(dayDate(cfg, n))}</span>
                  </div>
                  <div className="dm">{metaOf(r)}</div>
                </div>
                <div className={'dv ' + (net > 0 ? 'mint' : net < 0 ? 'red' : 'dimc')}>{sgn(net)}</div>
              </button>
            );
          })
        ) : (
          <div className="empty">아직 기록이 없어요</div>
        )}
      </div>
    </>
  );
}
