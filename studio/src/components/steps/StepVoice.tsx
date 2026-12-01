/**
 * StepVoice.tsx — 「06 · 말투·목소리」
 * 말투 4종 · TTS 미리듣기 · 컨셉 맞춤 릴스 대본 편집.
 */
import { useEffect, useRef, useState } from 'react';
import { aiReady, generateScriptWithAi, synthesizeSpeech, type AiSettings } from '../../lib/ai';
import {
  estimateSeconds,
  playAudioBlob,
  speak,
  stopSpeech,
  ttsSupported,
  type SpeakHandle,
} from '../../lib/audio';
import { composeScript } from '../../lib/script';
import { TALK_STYLES, talkById } from '../../lib/styles';
import type { ConceptCard, Persona, TalkStyle } from '../../lib/types';
import { Field, Spinner } from '../ui';

export function StepVoice({
  persona,
  update,
  concept,
  ai,
  onNotice,
}: {
  persona: Persona;
  update: (patch: Partial<Persona>) => void;
  concept: ConceptCard | undefined;
  ai: AiSettings;
  onNotice: (message: string, tone?: 'ok' | 'warn') => void;
}) {
  const talk = talkById(persona.talkId);
  const [speaking, setSpeaking] = useState(false);
  const [loadingAi, setLoadingAi] = useState(false);
  const [loadingVoice, setLoadingVoice] = useState(false);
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
    setSpeaking(false);
  };

  const preview = async () => {
    const text = persona.script
      .split('\n')
      .filter((l) => l.trim().length > 0)
      .slice(0, 2)
      .join(' ');
    if (!text) {
      onNotice('대본이 비어 있어요. ‘컨셉으로 대본 쓰기’를 먼저 눌러 주세요.', 'warn');
      return;
    }
    const spoken = `${text} ${talk.ending}`;
    setSpeaking(true);
    stopSpeech();
    handleRef.current?.cancel();

    // 키가 OpenAI면 AI TTS를 먼저 시도하고, 안 되면 브라우저 음성으로 읽습니다.
    if (aiReady(ai)) {
      setLoadingVoice(true);
      try {
        const blob = await synthesizeSpeech(spoken, ai);
        if (blob) {
          handleRef.current = playAudioBlob(blob, () => setSpeaking(false));
          return;
        }
      } catch {
        /* 아래 Web Speech로 넘어갑니다. */
      } finally {
        setLoadingVoice(false);
      }
    }
    if (!ttsSupported()) {
      setSpeaking(false);
      onNotice('이 브라우저에서는 음성 미리듣기를 지원하지 않아요.', 'warn');
      return;
    }
    handleRef.current = speak(spoken, talk, () => setSpeaking(false));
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
      <Field label="말투 4종" hint="대본 낭독의 속도와 높이가 함께 바뀝니다">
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

      <div className="inlineRow">
        <button type="button" className="btn btn--ink" onClick={preview} disabled={speaking || loadingVoice}>
          {loadingVoice ? '음성 준비 중…' : speaking ? '재생 중…' : '목소리 미리듣기'}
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
        <span className="inlineRow__hint">
          {aiReady(ai) && ai.provider === 'openai'
            ? 'AI 음성(OpenAI TTS)으로 읽고, 안 되면 브라우저 음성으로 넘어가요'
            : ttsSupported()
              ? '브라우저 음성으로 읽습니다'
              : '이 브라우저는 음성 재생을 지원하지 않아요'}
        </span>
      </div>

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
