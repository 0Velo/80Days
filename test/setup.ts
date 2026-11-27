/* jsdom 환경 구성 — App 보다 먼저 실행되어야 한다 */
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html lang="ko"><body><div id="root"></div></body></html>', {
  url: 'http://localhost/80Days/',
  pretendToBeVisual: true,
});

const w = dom.window as unknown as Record<string, unknown>;
const g = globalThis as unknown as Record<string, unknown>;

const copy = [
  'window',
  'document',
  'HTMLElement',
  'HTMLInputElement',
  'Element',
  'Node',
  'Event',
  'MouseEvent',
  'KeyboardEvent',
  'FocusEvent',
  'FileReader',
  'Blob',
  'URL',
  'getComputedStyle',
];
for (const k of copy) {
  if (k === 'window') {
    g.window = dom.window;
  } else if (k in w) {
    g[k] = w[k];
  }
}
Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true });
Object.defineProperty(globalThis, 'localStorage', {
  value: dom.window.localStorage,
  configurable: true,
});
g.IS_REACT_ACT_ENVIRONMENT = true;

const errors: string[] = [];
dom.window.addEventListener('error', (e) => errors.push('window.error: ' + String(e.message)));
dom.window.addEventListener('unhandledrejection', (e) =>
  errors.push('unhandledrejection: ' + String((e as PromiseRejectionEvent).reason)),
);
(g as Record<string, unknown>).__errors = errors;

export { errors };
