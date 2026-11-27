import type { ReactNode } from 'react';
import type { TabKey } from '../types';

interface Props {
  tab: TabKey;
  onChange: (tab: TabKey) => void;
}

const TABS: { key: TabKey; label: string; icon: ReactNode }[] = [
  {
    key: 'home',
    label: '홈',
    icon: <path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" />,
  },
  {
    key: 'ledger',
    label: '장부',
    icon: (
      <>
        <path d="M5 4.5h11.5A2.5 2.5 0 0 1 19 7v13H7.5A2.5 2.5 0 0 1 5 17.5z" />
        <path d="M9 8.5h6M9 12h6M9 15.5h3.5" />
      </>
    ),
  },
  {
    key: 'todo',
    label: '할 일',
    icon: (
      <>
        <path d="M4.5 7.5l2 2 3.5-3.5M4.5 15.5l2 2 3.5-3.5" />
        <path d="M13 8.5h6.5M13 16.5h6.5" />
      </>
    ),
  },
  {
    key: 'set',
    label: '설정',
    icon: (
      <>
        <path d="M5 8h9M18 8h1M5 16h1M10 16h9" />
        <circle cx="16" cy="8" r="2.2" />
        <circle cx="8" cy="16" r="2.2" />
      </>
    ),
  },
];

export default function TabBar({ tab, onChange }: Props) {
  return (
    <nav className="tabbar">
      {TABS.map((t) => (
        <button
          key={t.key}
          className={'tb' + (tab === t.key ? ' on' : '')}
          data-tab={t.key}
          onClick={() => onChange(t.key)}
        >
          <svg viewBox="0 0 24 24">{t.icon}</svg>
          <span>{t.label}</span>
        </button>
      ))}
    </nav>
  );
}
