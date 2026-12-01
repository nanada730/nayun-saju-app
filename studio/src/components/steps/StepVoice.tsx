/**
 * StepVoice.tsx — 「05 · 말투 & 목소리(TTS)」
 * 캐릭터 말투 4종 + Chirp3-HD 한국어 목소리 6종 + 엔진 선택(자동/Chirp/브라우저/합성) + 대본 편집.
 */
import { useEffect, useRef, useState } from 'react';
import { aiReady, generateScriptWithAi, type AiSettings } from '../../lib/ai';
import { estimateSeconds, stopSpeech, type SpeakHandle } from '../../lib/audio';
import { composeScript } from '../../lib/script';
import { TALK_STYLES, talkById } from '../../lib/styles';
import {
  TTS_VOICES,
  previewNarration,
  voiceById,
  type TtsEngine,
  type TtsSettings,
} from '../../lib/tts';
import type { ConceptCard, Persona, TalkStyle } from '../../lib/types';
import { Field, Spinner } from '../ui';

const ENGINE_LABEL: Record<TtsEngine, string> = {
  auto: '자동 (Chirp → 브라우저 → 합성)',
  chirp: 'Google Chirp3-HD',
  browser: '브라우저 음성',
  synth: '합성 톤 (키 없이도 들리게)',
};

export function StepVoice({
  persona,
  update,
  concept,
  ai,
  onNotice,
  tts,
  onTtsChange,
}: {
  persona: Persona;
  update: (patch: Partial<Persona>) => void;
  concept: ConceptCard | undefined;
  ai: AiSettings;
  onNotice: (message: string, tone?: 'ok' | 'warn') => void;
  tts: TtsSettings;
  onTtsChange: (next: TtsSettings) => void;
}) {
  const talk = talkById(persona.talkId);
  const [speaking, setSpeaking] = useState(false);
  const [loadingAi, setLoadingAi] = useState(false);
  const [note, setNote] = useState('');
  const handleRef = useRef<SpeakHandle | null>(null);
  const lineCount = persona.script.split('\n').filter((l) => l.trim().length > 0).length;

  useEffect(
    () => () => {
      stopSpeech();
      handleRef.current?.cancel();
    },
    [],
  );

  const applyTalk = (style: TalkStyle) => {
    update({ talkId: style.id });
    stopSpeech();
    handleRef.current?.cancel();
    setSpeaking(false);
  };

  const preview = async () => {
    const text = persona.script
      .split('\n')
      .filter((l) => l.trim().length > 0)
      .slice(0, 3)
      .join(' ');
    if (!text) {
      onNotice('대본이 비어 있어요. ‘컨셉으로 대본 쓰기’를 먼저 눌러 주세요.', 'warn');
      return;
    }
    setSpeaking(true);
    handleRef.current?.cancel();
    const result = await previewNarration(text, tts, talk, () => setSpeaking(false));
    handleRef.current = result.handle;
    setNote(result.note);
    if (result.engine === 'none') {
      setSpeaking(false);
      onNotice(result.note, 'warn');
    }
  };

  const writeLocal = () => {
    const lines = composeScript({
      nickname: persona.nickname || '해무리',
      talk,
      concept,
      conceptTitle: persona.conceptTitle,
    });
    update({ script: lines.join('\n') });
    onNotice('컨셉과 말투로 대본을 다시 썼어요. 문장은 직접 고쳐도 됩니다.', 'ok');
  };

  const writeAi = async () => {
    if (!aiReady(ai)) {
      writeLocal();
      onNotice('AI 키가 없어 로컬 조합으로 대본을 썼어요.', 'warn');
      return;
    }
    setLoadingAi(true);
    try {
      const lines = await generateScriptWithAi(persona, concept, ai, 6);
      const cleaned = lines.length > 0 ? lines : composeScript({
        nickname: persona.nickname || '해무리',
        talk,
        concept,
        conceptTitle: persona.conceptTitle,
      });
      update({ script: cleaned.join('\n') });
      onNotice('AI가 대본을 썼어요. 말투에 맞춰 다듬어 보세요.', 'ok');
    } catch (error) {
      const lines = composeScript({
        nickname: persona.nickname || '해무리',
        talk,
        concept,
        conceptTitle: persona.conceptTitle,
      });
      update({ script: lines.join('\n') });
      onNotice(
        `${error instanceof Error ? error.message : 'AI 대본에 실패했어요'} — 로컬 대본으로 대신했습니다.`,
        'warn',
      );
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <div className="stack">
      <Field label="캐릭터 말투" hint="대본 낭독의 속도와 높이가 함께 바뀝니다">
        <div className="talkRow">
          {TALK_STYLES.map((style) => (
            <button
              key={style.id}
              type="button"
              className={`talk${persona.talkId === style.id ? ' is-active' : ''}`}
              onClick={() => applyTalk(style)}
            >
              <strong>{style.label}</strong>
              <span>{style.summary}</span>
              <em>“{style.sample}”</em>
            </button>
          ))}
        </div>
      </Field>

      <Field label="한국어 TTS 목소리" hint="Google Cloud TTS Chirp3-HD · 키가 없으면 브라우저 음성">
        <div className="voiceGrid">
          {TTS_VOICES.map((voice) => (
            <button
              key={voice.id}
              type="button"
              className={`voice${tts.voiceId === voice.id ? ' is-active' : ''}`}
              onClick={() => onTtsChange({ ...tts, voiceId: voice.id })}
            >
              <span className={`voice__gender voice__gender--${voice.gender === '여성' ? 'f' : 'm'}`}>{voice.gender}</span>
              <strong>{voice.label}</strong>
              <span>{voice.mood}</span>
            </button>
          ))}
        </div>
      </Field>

      <div className="inlineRow">
        <label className="selectWrap">
          <span className="selectWrap__label">엔진</span>
          <select
            className="input input--select"
            value={tts.engine}
            onChange={(event) => onTtsChange({ ...tts, engine: event.target.value as TtsEngine })}
          >
            {(Object.keys(ENGINE_LABEL) as TtsEngine[]).map((key) => (
              <option key={key} value={key}>
                {ENGINE_LABEL[key]}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="btn btn--ink" onClick={preview} disabled={speaking}>
          {speaking ? '재생 중…' : `${voiceById(tts.voiceId).label} 목소리 미리듣기`}
        </button>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => {
            stopSpeech();
            handleRef.current?.cancel();
            setSpeaking(false);
          }}
        >
          멈춤
        </button>
      </div>
      {note ? <p className="hint">{note}</p> : null}

      <Field
        label="릴스 대본"
        hint={`${lineCount}줄 · 약 ${estimateSeconds(persona.script, talk)}초`}
      >
        <textarea
          className="input input--area input--script"
          rows={7}
          value={persona.script}
          placeholder="한 줄에 한 문장씩. 미리보기 자막이 이 줄 순서대로 넘어갑니다."
          onChange={(event) => update({ script: event.target.value })}
        />
      </Field>

      <div className="inlineRow">
        <button type="button" className="btn btn--line" onClick={writeLocal}>
          컨셉으로 대본 쓰기
        </button>
        <button type="button" className="btn btn--line" onClick={writeAi} disabled={loadingAi}>
          {loadingAi ? <Spinner label="AI 집필 중" /> : 'AI로 대본 쓰기'}
        </button>
        <span className="inlineRow__hint">
          {aiReady(ai) ? 'AI가 컨셉·말투를 반영해 6줄을 씁니다' : '키가 없으면 로컬 조합으로 씁니다'}
        </span>
      </div>
    </div>
  );
}
