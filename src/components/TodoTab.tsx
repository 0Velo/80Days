import { useState } from 'react';
import type { AppCtx } from '../types';
import { todoStats } from '../storage';
import TodoItem from './TodoItem';

export default function TodoTab({ ctx }: { ctx: AppCtx }) {
  const { state, today } = ctx;
  const list = state.todos[today] || [];
  const st = todoStats(state, today);
  const [draft, setDraft] = useState('');

  return (
    <>
      <div className="hd">
        <div className="brand">
          <i />
          할 일
        </div>
        <div className="pill">{st.done + '/' + st.total}</div>
      </div>

      <div className="bar" style={{ margin: '2px 0 16px' }}>
        <i style={{ width: (st.total ? (st.done / st.total) * 100 : 0).toFixed(1) + '%' }} />
      </div>

      <div className="card list-card" style={{ paddingBottom: 14 }}>
        <div>
          {list.length ? (
            list.map((t) => (
              <TodoItem
                key={t.id}
                todo={t}
                editable
                onToggle={() => ctx.toggleTodo(today, t.id)}
                onDelete={() => ctx.deleteTodo(today, t.id)}
                onRename={(v) => ctx.renameTodo(today, t.id, v)}
              />
            ))
          ) : (
            <div className="empty">할 일을 추가해 보세요</div>
          )}
        </div>
        <form
          className="add"
          onSubmit={(e) => {
            e.preventDefault();
            const v = draft.trim();
            if (!v) return;
            ctx.addTodo(today, v);
            setDraft('');
          }}
        >
          <input
            placeholder="할 일 추가"
            maxLength={40}
            autoComplete="off"
            enterKeyHint="done"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <button type="submit" aria-label="추가">
            +
          </button>
        </form>
      </div>

      <p className="hint">
        항목을 누르면 완료 · 글자를 누르면 수정
        <br />
        완료 개수는 오늘 장부에 함께 표시됩니다.
      </p>
    </>
  );
}
