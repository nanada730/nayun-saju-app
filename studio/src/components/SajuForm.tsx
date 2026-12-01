import { useMemo } from 'react';
import type { BirthInput } from '../lib/engine';
import type { ChartSummary } from '../lib/types';

interface Props {
  value: BirthInput;
  chart: ChartSummary | null;
  onChange: (next: BirthInput) => void;
  onApply: () => void;
  onClear: () => void;
}

const pad = (n: number) => String(n).padStart(2, '0');

export default function SajuForm({ value, chart, onChange, onApply, onClear }: Props) {
  const dateValue = `${value.year}-${pad(value.month)}-${pad(value.day)}`;
  const set = (patch: Partial<BirthInput>) => onChange({ ...value, ...patch });

  const hours = useMemo(() => Array.from({ length: 24 }, (_, i) => pad(i)), []);
  const minutes = useMemo(() => Array.from({ length: 12 }, (_, i) => pad(i * 5)), []);

  return (
    <div className="saju">
      <div className="saju__row">
        <div className="seg" role="group" aria-label="성별">
          <button
            type="button"
            className={value.gender === 'female' ? 'on' : ''}
            onClick={() => set({ gender: 'female' })}
          >
            여성
          </button>
          <button
            type="button"
            className={value.gender === 'male' ? 'on' : ''}
            onClick={() => set({ gender: 'male' })}
          >
            남성
          </button>
        </div>
        <div className="seg" role="group" aria-label="달력">
          <button
            type="button"
            className={value.calendar === 'solar' ? 'on' : ''}
            onClick={() => set({ calendar: 'solar', isLeapMonth: false })}
          >
            양력
          </button>
          <button
            type="button"
            className={value.calendar === 'lunar' ? 'on' : ''}
            onClick={() => set({ calendar: 'lunar' })}
          >
            음력
          </button>
          {value.calendar === 'lunar' && (
            <button
              type="button"
              className={value.isLeapMonth ? 'on' : ''}
              onClick={() => set({ isLeapMonth: !value.isLeapMonth })}
              title="음력 윤달"
            >
              윤달
            </button>
          )}
        </div>
      </div>

      <label className="field">
        <span>생년월일</span>
        <input
          type="date"
          min="1900-01-01"
          max="2030-12-31"
          value={dateValue}
          onChange={(e) => {
            const [y, m, d] = e.target.value.split('-').map(Number);
            if (y && m && d) set({ year: y, month: m, day: d });
          }}
        />
      </label>

      <label className="check">
        <input
          type="checkbox"
          checked={value.unknownTime}
          onChange={(e) => set({ unknownTime: e.target.checked })}
        />
        <span>태어난 시각을 몰라요 (삼주 모드 — 시각 없이도 일주·오행은 나와요)</span>
      </label>

      <div className="saju__row">
        <label className="field field--sm">
          <span>시</span>
          <select
            value={pad(value.hour)}
            disabled={value.unknownTime}
            onChange={(e) => set({ hour: Number(e.target.value) })}
          >
            {hours.map((h) => (
              <option key={h} value={h}>{h}시</option>
            ))}
          </select>
        </label>
        <label className="field field--sm">
          <span>분</span>
          <select
            value={pad(Math.round(value.minute / 5) * 5 % 60)}
            disabled={value.unknownTime}
            onChange={(e) => set({ minute: Number(e.target.value) })}
          >
            {minutes.map((m) => (
              <option key={m} value={m}>{m}분</option>
            ))}
          </select>
        </label>
        <div className="saju__actions">
          <button type="button" className="btn btn--primary" onClick={onApply}>
            내 사주로 맞추기
          </button>
          {chart && (
            <button type="button" className="btn btn--ghost" onClick={onClear}>
              사주 빼기
            </button>
          )}
        </div>
      </div>

      {chart && (
        <div className="chartbox">
          <div className="chartbox__head">
            <strong>{chart.dayPillar}</strong>
            <span>{chart.badge}</span>
          </div>
          <dl>
            <div><dt>명식</dt><dd>{chart.pillars.join(' · ')}</dd></div>
            <div><dt>오행</dt><dd>{chart.elementLine}</dd></div>
            <div><dt>십성</dt><dd>{chart.tenGodLine}</dd></div>
            <div><dt>대운</dt><dd>{chart.luckLine}</dd></div>
          </dl>
          <ul className="chartbox__lines">
            {chart.lines.map((l, i) => (
              <li key={i}>{l}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
