import { useEffect, useState } from 'react';
import type { AppCtx, DayRecord } from '../types';
import { blank, dayDate, incOf, isRecorded } from '../storage';
import { mmdd, num, sgn, won } from '../format';
import MoneyInput from './MoneyInput';

interface Props {
  ctx: AppCtx;
  open: boolean;
  day: number;
  onClose: () => void;
  onNavigate: (delta: number) => void;
}

export default function EntrySheet({ ctx, open, day, onClose, onNavigate }: Props) {
  const { state } = ctx;
  const cfg = state.cfg;
  const rec: DayRecord = state.days[day] || blank();

  const [memo, setMemo] = useState('');
  const [hours, setHours] = useState('');

  // 시트를 열거나 날짜를 옮길 때만 텍스트 입력을 다시 채운다 (입력 중 덮어쓰지 않음)
  useEffect(() => {
    if (!open) return;
    const r = state.days[day] || blank();
    setMemo(r.memo || '');
    setHours(r.hours || '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, day]);

  function patch(p: Partial<DayRecord>) {
    ctx.mutate((s) => {
      const base = s.days[day] ? { ...s.days[day] } : blank();
      const next: DayRecord = { ...base, ...p };
      if (isRecorded(next)) s.days[day] = next;
      else delete s.days[day];
    });
  }

  const inc = incOf(rec);
  const net = inc - num(rec.spent);
  const half = net > 0 ? Math.round(net / 2) : 0;

  return (
    <>
      <div className={'sheet-bg' + (open ? ' on' : '')} onClick={onClose} />
      <div className={'sheet' + (open ? ' on' : '')} role="dialog" aria-modal="true" aria-label="기록 입력">
        <div className="sheet-head">
          <button className="sh-x" aria-label="닫기" onClick={onClose}>
            ✕
          </button>
          <div className="sh-mid">
            <button className="sh-nav" aria-label="이전 날" disabled={day <= 1} onClick={() => onNavigate(-1)}>
              ‹
            </button>
            <div className="sh-date">
              Day {day}
              <span>{mmdd(dayDate(cfg, day))}</span>
            </div>
            <button
              className="sh-nav"
              aria-label="다음 날"
              disabled={day >= cfg.days}
              onClick={() => onNavigate(1)}
            >
              ›
            </button>
          </div>
          <button className="sh-done" onClick={onClose}>
            완료
          </button>
        </div>

        <div className="sheet-body">
          <div className="sh-title">
            수입 <span>{won(inc)}</span>
          </div>
          <div className="r">
            <span>배민</span>
            <MoneyInput value={num(rec.baemin)} onChange={(v) => patch({ baemin: v })} />
          </div>
          <div className="r">
            <span>쿠팡이츠</span>
            <MoneyInput value={num(rec.coupang)} onChange={(v) => patch({ coupang: v })} />
          </div>
          <div className="r">
            <span>
              히팅{' '}
              <em style={{ fontStyle: 'normal', fontSize: 11, color: 'var(--dim)' }}>조선소</em>
            </span>
            <MoneyInput value={num(rec.hitting)} onChange={(v) => patch({ hitting: v })} />
          </div>
          <div className="r">
            <span>기타</span>
            <MoneyInput value={num(rec.etc)} onChange={(v) => patch({ etc: v })} />
          </div>

          <div className="sh-title">지출</div>
          <div className="r">
            <span>쓴 돈</span>
            <MoneyInput value={num(rec.spent)} onChange={(v) => patch({ spent: v })} />
          </div>
          <div className="r">
            <span>메모</span>
            <input
              className="txt-in"
              maxLength={40}
              autoComplete="off"
              placeholder="식비 8,000"
              value={memo}
              onChange={(e) => {
                setMemo(e.target.value);
                patch({ memo: e.target.value.trim() });
              }}
            />
          </div>

          <div className="sh-title">적금</div>
          <div className="r">
            <span>적금 이체</span>
            <MoneyInput value={num(rec.save)} onChange={(v) => patch({ save: v })} />
          </div>
          <button
            className="chip"
            disabled={half <= 0}
            onClick={() => {
              if (half <= 0) return;
              patch({ save: half });
              ctx.toast('적금 이체 ' + won(half));
            }}
          >
            {half > 0 ? '반 저축 ' + won(half) + ' 넣기' : '반 저축할 금액이 없어요'}
          </button>

          <div className="sh-title">근무</div>
          <div className="r">
            <span>배달 건수</span>
            <MoneyInput
              value={num(rec.deliveries)}
              unit="건"
              maxDigits={3}
              onChange={(v) => patch({ deliveries: v })}
            />
          </div>
          <div className="r">
            <span>근무 시간</span>
            <input
              className="txt-in"
              maxLength={20}
              autoComplete="off"
              placeholder="19:30~20:00"
              value={hours}
              onChange={(e) => {
                setHours(e.target.value);
                patch({ hours: e.target.value.trim() });
              }}
            />
          </div>

          <div className="sh-title">체크</div>
          <div className="r">
            <span>히팅 출근</span>
            <button
              className="sw"
              role="switch"
              aria-checked={rec.cHitting}
              onClick={() => patch({ cHitting: !rec.cHitting })}
            >
              <i />
            </button>
          </div>
          <div className="r">
            <span>배달 뜀</span>
            <button
              className="sw"
              role="switch"
              aria-checked={rec.cDelivery}
              onClick={() => patch({ cDelivery: !rec.cDelivery })}
            >
              <i />
            </button>
          </div>
          <div className="r" style={{ borderBottom: 0 }}>
            <span>반 저축함</span>
            <button
              className="sw"
              role="switch"
              aria-checked={rec.cHalfSave}
              onClick={() => {
                const turningOn = !rec.cHalfSave;
                const p: Partial<DayRecord> = { cHalfSave: turningOn };
                if (turningOn && half > 0 && num(rec.save) === 0) p.save = half;
                patch(p);
              }}
            >
              <i />
            </button>
          </div>
        </div>

        <div className="sheet-foot">
          <div>
            <span className="k">순수익</span>
            <b className={net > 0 ? 'mint' : net < 0 ? 'red' : ''}>{sgn(net)}</b>
          </div>
          <div>
            <span className="k">반 저축 권장</span>
            <b>{won(half)}</b>
          </div>
        </div>
      </div>
    </>
  );
}
