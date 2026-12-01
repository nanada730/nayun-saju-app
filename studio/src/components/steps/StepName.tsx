/**
 * StepName.tsx — 「02 · 이름 (MY NAME)」
 * 한 줄 인물 이미지 · 내 설명으로 닉네임 추천(6칩) · 최종 닉네임 확정.
 */
import { useState } from 'react';
import { aiReady, suggestNicknamesWithAi, type AiSettings } from '../../lib/ai';
import { suggestNicknames } from '../../lib/nickname';
import type { NicknameCandidate, Persona } from '../../lib/types';
import { Field, Spinner } from '../ui';

export function StepName({
  persona,
  ai,
  update,
  onNotice,
}: {
  persona: Persona;
  ai: AiSettings;
  update: (patch: Partial<Persona>) => void;
  onNotice: (message: string, tone?: 'ok' | 'warn') => void;
}) {
  const [candidates, setCandidates] = useState<NicknameCandidate[]>([]);
  const [loading, setLoading] = useState(false);
  const [seed, setSeed] = useState(0);
  const [confirmed, setConfirmed] = useState(false);

  const runSuggest = async () => {
    const description = persona.nameDescription.trim();
    if (description.length < 2) {
      onNotice('설명을 한 줄만 적어 주세요. 그 문장에서 낱말을 읽어 이름을 만듭니다.', 'warn');
      return;
    }
    if (aiReady(ai)) {
      setLoading(true);
      try {
        const names = await suggestNicknamesWithAi(description, persona.gender, ai);
        setCandidates(
          names.map((value) => ({ value, reason: 'AI가 설명을 읽고 지어 봤어요' })),
        );
        onNotice('AI 추천 6개를 받았어요.', 'ok');
      } catch (error) {
        const local = suggestNicknames(description, persona.gender, seed);
        setCandidates(local);
        onNotice(
          `${error instanceof Error ? error.message : 'AI 추천에 실패했어요'} — 로컬 추천으로 대신했습니다.`,
          'warn',
        );
      } finally {
        setLoading(false);
      }
      return;
    }
    setCandidates(suggestNicknames(description, persona.gender, seed));
    setSeed((s) => s + 1);
  };

  return (
    <div className="stack">
      <Field label="한 줄 인물 이미지" hint="사진 대신 글로 먼저 그려 둡니다">
        <input
          className="input"
          value={persona.imageLine}
          placeholder="예: 한옥 마루에 앉은 30대 여성, 남색 저고리, 차분한 눈"
          onChange={(event) => update({ imageLine: event.target.value })}
        />
      </Field>

      <Field label="내 설명" hint="이 문장에서 낱말을 읽어 닉네임을 만듭니다">
        <textarea
          className="input input--area"
          rows={3}
          value={persona.nameDescription}
          placeholder="예: 달빛과 매화가 어울리는 차분한 상담가. 30대 여성, 한복, 낮은 목소리로 연애 고민을 들어주는 사람"
          onChange={(event) => update({ nameDescription: event.target.value })}
        />
      </Field>

      <div className="inlineRow">
        <button type="button" className="btn btn--ink" onClick={runSuggest} disabled={loading}>
          {loading ? <Spinner label="AI가 읽는 중" /> : '내 설명으로 닉네임 추천받기'}
        </button>
        <span className="inlineRow__hint">
          {aiReady(ai) ? 'AI 키가 설정되어 있어 AI 추천으로 동작해요' : '키 없이 설명 낱말로 추천해요 (로컬)'}
        </span>
      </div>

      {candidates.length > 0 ? (
        <div className="nickRow">
          {candidates.map((cand) => (
            <button
              key={cand.value}
              type="button"
              className={`nick${persona.nickname === cand.value ? ' is-active' : ''}`}
              onClick={() => {
                update({ nickname: cand.value });
                setConfirmed(false);
              }}
              title={cand.reason}
            >
              <strong>{cand.value}</strong>
              <span>{cand.reason}</span>
            </button>
          ))}
        </div>
      ) : (
        <p className="hint">추천을 누르면 여기에 6개 칩이 나옵니다.</p>
      )}

      <Field label="최종 닉네임" hint="직접 고쳐도 됩니다">
        <div className="inlineRow">
          <input
            className="input"
            value={persona.nickname}
            placeholder="예: 한결"
            maxLength={12}
            onChange={(event) => {
              update({ nickname: event.target.value });
              setConfirmed(false);
            }}
          />
          <button
            type="button"
            className="btn btn--line"
            onClick={() => {
              if (!persona.nickname.trim()) {
                onNotice('닉네임을 먼저 적어 주세요.', 'warn');
                return;
              }
              setConfirmed(true);
              onNotice(`‘${persona.nickname.trim()}’(으)로 확정했어요. 상단 ‘인물 저장’으로 보관함에 남길 수 있어요.`, 'ok');
            }}
            disabled={confirmed}
          >
            {confirmed ? '확정됨' : '이 이름으로 확정'}
          </button>
        </div>
      </Field>
    </div>
  );
}
