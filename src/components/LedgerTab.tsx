import type { AppCtx } from '../types';
import { clampDay, dayDate, incOf, isRecorded, metaOf, todoStats } from '../storage';
import { mmdd, num, sgn } from '../format';

interface Props {
  ctx: AppCtx;
  filter: 'rec' | 'all';
  setFilter: (f: 'rec' | 'all') => void;
}

export default function LedgerTab({ ctx, filter, setFilter }: Props) {
  const { state, stats: c, today } = ctx;
  const cfg = state.cfg;
  const N = cfg.days;

  let ns: number[] = [];
  for (let n = 1; n <= N; n++) ns.push(n);
  if (filter === 'rec') {
    ns = ns.filter((k) => state.days[k] && isRecorded(state.days[k]));
    ns.reverse();
  }

  return (
    <>
      <div className="hd">
        <div className="brand">
          <i />
          장부
        </div>
        <div className="pill">{c.rec}일 기록</div>
      </div>

      <div className="seg">
        <button className={filter === 'rec' ? 'on' : ''} data-f="rec" onClick={() => setFilter('rec')}>
          기록된 날
        </button>
        <button className={filter === 'all' ? 'on' : ''} data-f="all" onClick={() => setFilter('all')}>
          전체 <span>{N}</span>일
        </button>
      </div>

      <div className="ledger">
        {ns.length ? (
          <div className="card list-card">
            {ns.map((k) => {
              const r = state.days[k];
              const rec = !!(r && isRecorded(r));
              const net = rec ? incOf(r) - num(r.spent) : 0;
              const isToday = dayDate(cfg, k) === today;
              let meta = rec ? metaOf(r) : '기록 없음';
              if (isToday) {
                const ts = todoStats(state, today);
                meta = (rec ? meta + ' · ' : '') + '할 일 ' + ts.done + '/' + ts.total;
              }
              return (
                <button key={k} className="drow" data-day={k} onClick={() => ctx.openSheet(k)}>
                  <div className="dl">
                    <div className="dt">
                      Day {k}
                      <span className="dd">
                        {mmdd(dayDate(cfg, k))}
                        {isToday ? ' · 오늘' : ''}
                      </span>
                    </div>
                    <div className="dm">{meta}</div>
                  </div>
                  <div className={'dv ' + (rec ? (net > 0 ? 'mint' : net < 0 ? 'red' : 'dimc') : 'dimc')}>
                    {rec ? sgn(net) : '—'}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <>
            <div className="card list-card">
              <div className="empty">
                아직 기록이 없어요
                <br />
                아래에서 오늘 기록을 남겨 보세요
              </div>
            </div>
            <button className="btn-primary" onClick={() => ctx.openSheet(clampDay(cfg, ctx.todayNo))}>
              오늘 기록하기
            </button>
          </>
        )}
      </div>
    </>
  );
}
