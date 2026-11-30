import { useEffect, useMemo, useState } from 'react';
import { isValidSolarDate, lunarToSolar, solarToLunar } from 'manseryeok';
import {
  DAY_BOUNDARY_LABEL,
  PLACES,
  type BirthInput,
} from '../lib/engine';
import type { Profile } from '../lib/profiles';
import { IconBack } from './Icons';

interface Props {
  initial?: Profile | null;
  onSave: (input: BirthInput, existingId: string | null) => void;
  onCancel: () => void;
  /** 첫 화면에서는 뒤로 갈 곳이 없으므로 취소 버튼을 숨깁니다. */
  allowCancel?: boolean;
}

const YEARS = (() => {
  const out: number[] = [];
  for (let y = 2030; y >= 1920; y--) out.push(y);
  return out;
})();

const pad = (n: number) => String(n).padStart(2, '0');

export function ProfileForm({ initial, onSave, onCancel, allowCancel = true }: Props) {
  const base = initial?.input;
  const [name, setName] = useState(base?.name ?? '');
  const [gender, setGender] = useState<'female' | 'male'>(base?.gender ?? 'female');
  const [calendar, setCalendar] = useState<'solar' | 'lunar'>(base?.calendar ?? 'solar');
  const [leap, setLeap] = useState(base?.isLeapMonth ?? false);
  const [year, setYear] = useState(base ? String(base.year) : '');
  const [month, setMonth] = useState(base ? String(base.month) : '1');
  const [day, setDay] = useState(base ? String(base.day) : '1');
  const [unknownTime, setUnknownTime] = useState(base?.unknownTime ?? false);
  const [hour, setHour] = useState(base ? String(base.hour) : '12');
  const [minute, setMinute] = useState(base ? pad(base.minute) : '00');
  const [placeId, setPlaceId] = useState(base?.placeId ?? 'seoul');
  const [trueSolarTime, setTrueSolarTime] = useState(base?.trueSolarTime ?? true);
  const [dayBoundary, setDayBoundary] = useState<BirthInput['dayBoundary']>(base?.dayBoundary ?? 'midnight');
  const [error, setError] = useState<string | null>(null);

  // 날짜·달력·시각을 고치면 이전 오류 문구는 바로 지웁니다.
  // (음력 오류를 고친 뒤에도 "변환할 수 없는 날짜"가 남아 있던 문제)
  useEffect(() => {
    setError(null);
  }, [name, gender, calendar, leap, year, month, day, unknownTime, hour, minute, placeId, trueSolarTime, dayBoundary]);

  const preview = useMemo(() => {
    const y = Number(year);
    const m = Number(month);
    const d = Number(day);
    if (!y || !m || !d) return null;
    try {
      if (calendar === 'lunar') {
        const s = lunarToSolar(y, m, d, leap);
        return `양력 ${s.year}.${pad(s.month)}.${pad(s.day)} 기준으로 계산됩니다`;
      }
      if (!isValidSolarDate(y, m, d)) return '없는 날짜입니다';
      const l = solarToLunar(y, m, d);
      return `음력 ${l.year}.${pad(l.month)}.${pad(l.day)}${l.isLeapMonth ? '(윤달)' : ''}`;
    } catch {
      return '변환할 수 없는 날짜입니다';
    }
  }, [year, month, day, calendar, leap]);

  const daysInMonth = (() => {
    const y = Number(year) || 2000;
    const m = Number(month) || 1;
    if (calendar === 'solar') return new Date(y, m, 0).getDate();
    return 30;
  })();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const y = Number(year);
    const m = Number(month);
    const d = Number(day);
    if (!y || y < 1920 || y > 2030) return setError('출생 연도를 1920~2030 사이로 입력해 주세요.');
    if (!m || m < 1 || m > 12) return setError('출생 월을 선택해 주세요.');
    if (!d || d < 1 || d > 31) return setError('출생 일을 선택해 주세요.');
    if (calendar === 'solar' && !isValidSolarDate(y, m, d)) return setError('달력에 없는 날짜입니다. 생년월일을 확인해 주세요.');
    if (calendar === 'lunar') {
      try {
        lunarToSolar(y, m, d, leap);
      } catch {
        return setError('음력으로 변환할 수 없는 날짜입니다. 윤달 여부와 날짜를 확인해 주세요.');
      }
    }
    const h = unknownTime ? 12 : Number(hour);
    const mi = unknownTime ? 0 : Number(minute);
    if (!unknownTime && (Number.isNaN(h) || h < 0 || h > 23 || Number.isNaN(mi) || mi < 0 || mi > 59)) {
      return setError('출생 시각을 확인해 주세요.');
    }
    onSave(
      {
        name: name.trim() || '이름 없음',
        gender,
        calendar,
        isLeapMonth: calendar === 'lunar' ? leap : false,
        year: y,
        month: m,
        day: d,
        hour: h,
        minute: mi,
        unknownTime,
        placeId,
        trueSolarTime,
        dayBoundary,
      },
      initial?.id ?? null,
    );
  }

  return (
    <div className="fade-in">
      {allowCancel && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '8px 0 12px' }}>
          <button className="icon-btn" onClick={onCancel} aria-label="뒤로">
            <IconBack width={16} height={16} />
          </button>
          <div>
            <div className="eyebrow">{initial ? '프로필 수정' : '새 프로필'}</div>
            <h2 style={{ fontFamily: 'var(--serif)', fontSize: 20, margin: '2px 0 0' }}>사주 정보 입력</h2>
          </div>
        </div>
      )}

      <form className="card form-card" onSubmit={submit}>
        <span className="ok-badge">✓ 시각 몰라도 OK — 세 기둥(삼주)으로 봅니다</span>
        <div className="field">
          <label htmlFor="f-name">이름 (표시용)</label>
          <input
            id="f-name"
            type="text"
            placeholder="예: 나, 엄마, 지수"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={20}
            autoComplete="off"
          />
          <span className="field-help">이 기기에만 저장됩니다. 실명이 아니어도 됩니다.</span>
        </div>

        <div className="field">
          <span className="field-label">성별</span>
          <div className="segment" role="group" aria-label="성별">
            <button type="button" aria-pressed={gender === 'female'} onClick={() => setGender('female')}>여성</button>
            <button type="button" aria-pressed={gender === 'male'} onClick={() => setGender('male')}>남성</button>
          </div>
          <span className="field-help">대운의 순행·역행을 정하는 데만 씁니다.</span>
        </div>

        <div className="field">
          <span className="field-label">달력</span>
          <div className="segment" role="group" aria-label="달력">
            <button type="button" aria-pressed={calendar === 'solar'} onClick={() => setCalendar('solar')}>양력</button>
            <button type="button" aria-pressed={calendar === 'lunar'} onClick={() => setCalendar('lunar')}>음력</button>
          </div>
          {calendar === 'lunar' && (
            <label className="checkbox-row" style={{ marginTop: 4 }}>
              <input type="checkbox" checked={leap} onChange={(e) => setLeap(e.target.checked)} />
              윤달로 태어났어요
            </label>
          )}
        </div>

        <div className="field">
          <label htmlFor="f-year">생년월일</label>
          <div className="field-row three">
            <select id="f-year" value={year} onChange={(e) => setYear(e.target.value)} aria-label="출생 연도">
              <option value="">연도</option>
              {YEARS.map((y) => (
                <option key={y} value={y}>{y}년</option>
              ))}
            </select>
            <select value={month} onChange={(e) => setMonth(e.target.value)} aria-label="출생 월">
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>{m}월</option>
              ))}
            </select>
            <select value={day} onChange={(e) => setDay(e.target.value)} aria-label="출생 일">
              {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => (
                <option key={d} value={d}>{d}일</option>
              ))}
            </select>
          </div>
          {preview && <span className="field-help">{preview}</span>}
        </div>

        <div className="switch-row">
          <div className="text">
            <b>태어난 시각 모름 (삼주 모드)</b>
            <span>시각을 모르면 연·월·일 세 기둥으로 봅니다. 연·월 경계는 정오 기준으로 판정합니다.</span>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={unknownTime}
              onChange={(e) => setUnknownTime(e.target.checked)}
              aria-label="태어난 시각 모름"
            />
            <span className="track" />
            <span className="knob" />
          </label>
        </div>

        {!unknownTime && (
          <div className="field">
            <label htmlFor="f-hour">태어난 시각</label>
            <div className="field-row two">
              <select id="f-hour" value={hour} onChange={(e) => setHour(e.target.value)} aria-label="출생 시">
                {Array.from({ length: 24 }, (_, i) => i).map((h) => (
                  <option key={h} value={h}>{pad(h)}시</option>
                ))}
              </select>
              <select value={minute} onChange={(e) => setMinute(e.target.value)} aria-label="출생 분">
                {Array.from({ length: 60 }, (_, i) => i).map((m) => (
                  <option key={m} value={pad(m)}>{pad(m)}분</option>
                ))}
              </select>
            </div>
            <span className="field-help">출생신고서나 어머니의 기억이 다를 수 있어요. 아는 만큼만 넣으면 됩니다.</span>
          </div>
        )}

        <div className="field">
          <label htmlFor="f-place">출생지</label>
          <select id="f-place" value={placeId} onChange={(e) => setPlaceId(e.target.value)}>
            {PLACES.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <span className="field-help">진태양시를 켜면 출생지 경도만큼 태양 시각을 보정합니다(경도 1° = 4분).</span>
        </div>

        <div className="switch-row">
          <div className="text">
            <b>진태양시 보정</b>
            <span>경도·균시차·과거 표준시와 서머타임을 반영합니다. 1954~61년생, 1987·88년 여름 출생은 차이가 큽니다.</span>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={trueSolarTime}
              onChange={(e) => setTrueSolarTime(e.target.checked)}
              aria-label="진태양시 보정"
            />
            <span className="track" />
            <span className="knob" />
          </label>
        </div>

        <div className="field">
          <label htmlFor="f-boundary">야자시 관법 (밤 11시 이후 출생)</label>
          <select
            id="f-boundary"
            value={dayBoundary}
            onChange={(e) => setDayBoundary(e.target.value as BirthInput['dayBoundary'])}
            disabled={unknownTime}
          >
            {Object.entries(DAY_BOUNDARY_LABEL).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <span className="field-help">학파마다 밤 11시를 다음 날로 보는 기준이 다릅니다. 기본은 자정 경계입니다.</span>
        </div>

        {error && <div className="form-error">{error}</div>}

        <div className="form-actions">
          {allowCancel && (
            <button type="button" className="btn" onClick={onCancel}>취소</button>
          )}
          <button type="submit" className="btn btn-primary">
            {initial ? '수정 저장' : '사주 보기'}
          </button>
        </div>
      </form>

      <p className="tiny" style={{ marginTop: 14, textAlign: 'center' }}>
        입력한 정보는 이 기기 브라우저(localStorage)에만 저장되며 어디로도 전송되지 않습니다.
      </p>
    </div>
  );
}
