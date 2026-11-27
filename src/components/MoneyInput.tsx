import { useEffect, useRef, useState } from 'react';
import { fmt, num } from '../format';

interface Props {
  value: number;
  onChange: (v: number) => void;
  placeholder?: string;
  unit?: string;
  maxDigits?: number;
}

/** 금액 입력: 입력 중 천 단위 콤마, blur 시 정리 (기존 앱의 maskMoney와 동일) */
export default function MoneyInput({ value, onChange, placeholder = '0', unit = '원', maxDigits = 9 }: Props) {
  const [text, setText] = useState(() => (num(value) ? fmt(num(value)) : ''));
  const focused = useRef(false);

  useEffect(() => {
    if (!focused.current) setText(num(value) ? fmt(num(value)) : '');
  }, [value]);

  return (
    <label className="amt">
      <input
        inputMode="numeric"
        autoComplete="off"
        placeholder={placeholder}
        value={text}
        onFocus={() => {
          focused.current = true;
        }}
        onChange={(e) => {
          const raw = e.target.value.replace(/[^\d]/g, '').slice(0, maxDigits);
          setText(raw ? Number(raw).toLocaleString('ko-KR') : '');
          onChange(raw ? Number(raw) : 0);
        }}
        onBlur={() => {
          focused.current = false;
          setText(num(value) ? fmt(num(value)) : '');
        }}
      />
      <em>{unit}</em>
    </label>
  );
}
