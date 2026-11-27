export interface DayRecord {
  baemin: number;
  coupang: number;
  hitting: number;
  etc: number;
  spent: number;
  memo: string;
  save: number;
  deliveries: number;
  hours: string;
  cHitting: boolean;
  cDelivery: boolean;
  cHalfSave: boolean;
}

export interface Todo {
  id: string;
  t: string;
  done: boolean;
}

export interface Cfg {
  goal: number;
  days: number;
  start: string;
  enlist: string;
  bank: number;
  savings: number;
  auto: boolean;
  presets: string[];
}

/** localStorage `d80.ledger.v2` 와 동일한 스키마 */
export interface AppState {
  v: 2;
  cfg: Cfg;
  days: Record<number, DayRecord>;
  todos: Record<string, Todo[]>;
}

export interface Stats {
  inc: number;
  spent: number;
  net: number;
  save: number;
  rec: number;
  bank: number;
  savings: number;
  total: number;
  dBank: number;
  dSave: number;
}

export type TabKey = 'home' | 'ledger' | 'todo' | 'set';

export interface AppCtx {
  state: AppState;
  stats: Stats;
  today: string;
  todayNo: number;
  mutate: (fn: (s: AppState) => void) => void;
  openSheet: (day: number) => void;
  go: (tab: TabKey) => void;
  toast: (msg: string) => void;
  toggleTodo: (date: string, id: string) => void;
  deleteTodo: (date: string, id: string) => void;
  renameTodo: (date: string, id: string, text: string) => void;
  addTodo: (date: string, text: string) => void;
}
