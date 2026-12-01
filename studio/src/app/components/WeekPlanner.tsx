/**
 * WeekPlanner.tsx — 7일 자동 편성.
 *
 * 요일과 계절에 맞춰 7일치 상황을 배치하고, 7일치 카드(35장)와
 * 기획서를 ZIP 하나로 묶어 내려받습니다. — "상황을 프로그램이 자동으로 돌리는" 부분
 */
import { useMemo, useState } from 'react';
import { useStore } from '../store';
import { GROUPS, situationOf } from '../data/situations';
import { composeKit, lintKit } from '../lib/situationEngine';
import { planWeek } from '../lib/schedule';
import { buildZip, type ZipEntry } from '../lib/zip';
import { renderCardSet } from '../render/cards';
import { Icon } from '../icons';

function addDaysISO(start: string, n: number): string {
  const d = new Date(`${start}T00:00:00`);
  if (Number.isNaN(d.getTime())) return start;
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function WeekPlanner({ onPicked }: { onPicked?: () => void }) {
  const { p, set, palette, pickSituation, displayName } = useStore();
  const start = p.weekStart || todayISO();
  const days = useMemo(() => planWeek(start), [start]);
  const [busy, setBusy] = useState('');
  const [done, setDone] = useState('');

  const makeZip = async () => {
    if (busy) return;
    setDone('');
    const files: ZipEntry[] = [];
    const encoder = new TextEncoder();
    const lines: string[] = [
      '# 7일 상황 자동 편성',
      '',
      `- 기준일: ${start}`,
      `- 인물: ${displayName}`,
      `- 만든 곳: 사주의점 Seller · AI 상황 스튜디오`,
      '',
    ];

    for (let i = 0; i < days.length; i += 1) {
      const day = days[i];
      setBusy(`${i + 1} / ${days.length}일째 카드 만드는 중`);
      const kit = composeKit({
        situationId: day.situationId,
        tone: p.tone,
        name: displayName,
        variant: p.variant,
        asks: p.asks,
      });
      const cards = await renderCardSet(kit, {
        watermark: '사주의점',
        handle: '@haemuri.saju',
        accent: palette.hex,
      });
      const folder = `${i + 1}일_${day.weekday}_${day.label.replace(/\s+/g, '_')}`;
      for (const c of cards) {
        const buf = new Uint8Array(await c.blob.arrayBuffer());
        files.push({ name: `${folder}/${c.name}`, data: buf });
      }
      const lint = lintKit(kit);
      lines.push(
        `## ${i + 1}일 · ${day.date} (${day.weekday}) — ${day.label}`,
        '',
        `- 왜 이 상황: ${day.reason}`,
        `- 신호: ${situationOf(day.situationId).signal}`,
        `- 검수: ${lint.ok ? '통과' : '고칠 것 있음'}`,
        '',
        '```',
        ...kit.script,
        '```',
        '',
        '**게시 문구**',
        '',
        kit.post,
        '',
      );
    }

    files.push({ name: '7일_기획서.md', data: encoder.encode(lines.join('\n')) });
    const bytes = buildZip(files);
    const copy = new Uint8Array(bytes.length);
    copy.set(bytes);
    const blob = new Blob([copy], { type: 'application/zip' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `상황자동화_7일_${start}.zip`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 6000);
    setBusy('');
    setDone(`카드 ${files.length - 1}장 + 기획서를 ZIP으로 내려받았습니다.`);
  };

  return (
    <div className="week">
      <div className="week-head">
        <b>이번 주 자동 편성</b>
        <span className="tiny muted">{start} 부터 7일 · 요일과 계절에 맞춰 배치했습니다</span>
        <span className="spacer" />
        <button className="btn tiny" onClick={() => set({ weekStart: addDaysISO(start, -7) })}>
          지난 주
        </button>
        <button className="btn tiny" onClick={() => set({ weekStart: todayISO() })}>
          이번 주
        </button>
        <button className="btn tiny" onClick={() => set({ weekStart: addDaysISO(start, 7) })}>
          다음 주
        </button>
        <button className="btn btn-dark tiny" onClick={makeZip} disabled={!!busy}>
          <Icon name="download" size={12} />
          {busy || '7일치 카드+기획서 ZIP'}
        </button>
      </div>

      <div className="week-rows">
        {days.map((d, i) => (
          <div key={d.date} className={`week-row ${p.situationId === d.situationId ? 'on' : ''}`}>
            <span className="wk-day">
              {d.weekday}
              <i>{d.date.slice(5)}</i>
            </span>
            <span className={`wk-group g-${d.group}`}>{GROUPS.find((g) => g.id === d.group)?.short}</span>
            <span className="wk-label">
              <b>{d.label}</b>
              <em>{d.hook}</em>
            </span>
            <span className="wk-why">{d.reason}</span>
            <button
              className="btn tiny"
              onClick={() => {
                pickSituation(d.situationId);
                onPicked?.();
              }}
            >
              {i === 0 ? '불러오기' : '이 상황으로'}
            </button>
          </div>
        ))}
      </div>

      {done && (
        <p className="help ok">
          <Icon name="check" size={13} /> {done}
        </p>
      )}
    </div>
  );
}
