import { useCallback, useEffect, useRef, useState } from 'react';
import type { AppCtx, AppState, TabKey } from './types';
import { clampDay, cloneState, compute, loadState, persist, seedTodos, todayDay } from './storage';
import { kstToday, uid } from './format';
import HomeTab from './components/HomeTab';
import LedgerTab from './components/LedgerTab';
import TodoTab from './components/TodoTab';
import SettingsTab from './components/SettingsTab';
import EntrySheet from './components/EntrySheet';
import TabBar from './components/TabBar';

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [today, setToday] = useState<string>(() => kstToday());
  const [tab, setTab] = useState<TabKey>('home');
  const [ledgerFilter, setLedgerFilter] = useState<'rec' | 'all'>('rec');
  const [sheet, setSheet] = useState<{ open: boolean; day: number }>({ open: false, day: 1 });
  const [toastMsg, setToastMsg] = useState('');
  const toastTimer = useRef<number | undefined>(undefined);
  const appRef = useRef<HTMLDivElement>(null);

  const mutate = useCallback((fn: (s: AppState) => void) => {
    setState((prev) => {
      const next = cloneState(prev);
      fn(next);
      persist(next);
      return next;
    });
  }, []);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(''), 1900);
  }, []);

  useEffect(
    () => () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    },
    [],
  );

  /* 오늘의 할 일 프리셋 시드 (기존 앱과 동일: 날짜별 첫 진입 시 3개 생성) */
  useEffect(() => {
    if (!state.todos[today]) {
      mutate((s) => {
        seedTodos(s, today);
      });
    }
  }, [state.todos, today, mutate]);

  /* 1분마다 날짜 갱신 (자정 넘김·D-day) + 앱 복귀 시 */
  useEffect(() => {
    const t = window.setInterval(() => setToday(kstToday()), 60000);
    const vis = () => {
      if (!document.hidden) setToday(kstToday());
    };
    document.addEventListener('visibilitychange', vis);
    return () => {
      window.clearInterval(t);
      document.removeEventListener('visibilitychange', vis);
    };
  }, []);

  /* 시트 열림 동안 배경 스크롤 잠금 */
  useEffect(() => {
    document.body.classList.toggle('sheet-open', sheet.open);
  }, [sheet.open]);

  /* 키보드 열림 시 탭바 숨김 (시트 내부 입력은 제외) */
  useEffect(() => {
    const onIn = (e: FocusEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && el.tagName === 'INPUT' && !el.closest('.sheet')) document.body.classList.add('kb-open');
    };
    const onOut = () => {
      window.setTimeout(() => {
        const a = document.activeElement as HTMLElement | null;
        if (!a || a.tagName !== 'INPUT' || a.closest('.sheet')) document.body.classList.remove('kb-open');
      }, 80);
    };
    document.addEventListener('focusin', onIn);
    document.addEventListener('focusout', onOut);
    return () => {
      document.removeEventListener('focusin', onIn);
      document.removeEventListener('focusout', onOut);
    };
  }, []);

  const go = useCallback((t: TabKey) => {
    setTab(t);
    if (appRef.current) appRef.current.scrollTop = 0;
  }, []);

  const openSheet = useCallback(
    (day: number) => {
      setSheet({ open: true, day: clampDay(state.cfg, day) });
    },
    [state.cfg],
  );

  const toggleTodo = useCallback(
    (date: string, id: string) => {
      mutate((s) => {
        const list = seedTodos(s, date);
        s.todos[date] = list.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
      });
    },
    [mutate],
  );

  const deleteTodo = useCallback(
    (date: string, id: string) => {
      mutate((s) => {
        const list = seedTodos(s, date);
        s.todos[date] = list.filter((t) => t.id !== id);
      });
    },
    [mutate],
  );

  const renameTodo = useCallback(
    (date: string, id: string, text: string) => {
      mutate((s) => {
        const list = seedTodos(s, date);
        s.todos[date] = list.map((t) => (t.id === id ? { ...t, t: text.slice(0, 40) } : t));
      });
    },
    [mutate],
  );

  const addTodo = useCallback(
    (date: string, text: string) => {
      mutate((s) => {
        const list = seedTodos(s, date);
        s.todos[date] = [...list, { id: uid(), t: text.slice(0, 40), done: false }];
      });
    },
    [mutate],
  );

  const stats = compute(state);
  const ctx: AppCtx = {
    state,
    stats,
    today,
    todayNo: todayDay(state.cfg, today),
    mutate,
    openSheet,
    go,
    toast,
    toggleTodo,
    deleteTodo,
    renameTodo,
    addTodo,
  };

  return (
    <>
      <div className="shell">
        <div className="app" ref={appRef}>
          {tab === 'home' && <HomeTab ctx={ctx} />}
          {tab === 'ledger' && <LedgerTab ctx={ctx} filter={ledgerFilter} setFilter={setLedgerFilter} />}
          {tab === 'todo' && <TodoTab ctx={ctx} />}
          {tab === 'set' && <SettingsTab ctx={ctx} />}
        </div>
        <TabBar tab={tab} onChange={go} />
      </div>

      <EntrySheet
        ctx={ctx}
        open={sheet.open}
        day={sheet.day}
        onClose={() => setSheet((s) => ({ ...s, open: false }))}
        onNavigate={(delta) =>
          setSheet((s) => ({ ...s, day: clampDay(state.cfg, s.day + delta) }))
        }
      />

      <div className={'toast' + (toastMsg ? ' on' : '')}>{toastMsg}</div>
    </>
  );
}
