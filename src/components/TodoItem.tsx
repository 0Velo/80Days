import { useEffect, useRef, useState } from 'react';
import type { Todo } from '../types';

interface Props {
  todo: Todo;
  editable?: boolean;
  onToggle: () => void;
  onDelete: () => void;
  onRename: (t: string) => void;
}

export default function TodoItem({ todo, editable, onToggle, onDelete, onRename }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(todo.t);
  const inputRef = useRef<HTMLInputElement>(null);
  const closed = useRef(false);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  function finish() {
    if (closed.current) return;
    closed.current = true;
    const v = draft.trim();
    if (v) onRename(v);
    setEditing(false);
  }

  function startEdit() {
    if (!editable) return;
    closed.current = false;
    setDraft(todo.t);
    setEditing(true);
  }

  return (
    <div
      className={'t' + (todo.done ? ' done' : '')}
      data-id={todo.id}
      onClick={() => {
        if (!editing) onToggle();
      }}
    >
      <button
        className="tick"
        aria-label="완료"
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
      >
        <svg viewBox="0 0 24 24">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </button>

      {editing ? (
        <input
          ref={inputRef}
          className="t-edit"
          value={draft}
          maxLength={40}
          onChange={(e) => setDraft(e.target.value)}
          onClick={(e) => e.stopPropagation()}
          onBlur={finish}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              finish();
            }
            if (e.key === 'Escape') {
              e.stopPropagation();
              closed.current = true;
              setEditing(false);
            }
          }}
        />
      ) : (
        <button
          className="t-txt"
          onClick={(e) => {
            e.stopPropagation();
            if (editable) startEdit();
            else onToggle();
          }}
        >
          {todo.t}
        </button>
      )}

      <button
        className="t-del"
        aria-label="삭제"
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
        }}
      >
        ×
      </button>
    </div>
  );
}
