/**
 * SettingsPanel.tsx — 「계정·AI 설정」. 본인 Gemini/OpenAI 키를 이 브라우저에만 저장합니다.
 */
import { aiReady, type AiProvider, type AiSettings } from '../lib/ai';
import { recordingSupported } from '../lib/recorder';
import { ttsSupported } from '../lib/audio';
import { Field } from './ui';

export function SettingsPanel({
  ai,
  onChange,
  onNotice,
}: {
  ai: AiSettings;
  onChange: (next: AiSettings) => void;
  onNotice: (message: string, tone?: 'ok' | 'warn') => void;
}) {
  const ready = aiReady(ai);

  return (
    <div className="settings">
      <div className="settings__head">
        <h2>계정 · AI 설정</h2>
        <p>
          키를 넣으면 닉네임 추천·대본·인물 사진 생성이 AI로 바뀝니다. 넣지 않아도 로컬 추천과 Canvas
          프리뷰로 모든 기능이 동작합니다.
        </p>
      </div>

      <div className={`noticeBox${ready ? ' is-ok' : ''}`}>
        {ready
          ? `지금 ${ai.provider === 'gemini' ? 'Gemini' : 'OpenAI'} 키로 동작합니다.`
          : '지금은 키 없이 로컬 모드로 동작합니다.'}
      </div>

      <Field label="AI 제공자">
        <div className="segRow">
          {(['gemini', 'openai'] as AiProvider[]).map((provider) => (
            <button
              key={provider}
              type="button"
              className={`seg${ai.provider === provider ? ' is-active' : ''}`}
              onClick={() => onChange({ ...ai, provider })}
            >
              {provider === 'gemini' ? 'Google Gemini' : 'OpenAI'}
            </button>
          ))}
        </div>
      </Field>

      {ai.provider === 'gemini' ? (
        <Field label="Gemini API 키" hint="aistudio.google.com에서 발급">
          <input
            className="input input--mono"
            type="password"
            autoComplete="off"
            value={ai.geminiKey}
            placeholder="AIza..."
            onChange={(event) => onChange({ ...ai, geminiKey: event.target.value })}
          />
        </Field>
      ) : (
        <Field label="OpenAI API 키" hint="platform.openai.com에서 발급">
          <input
            className="input input--mono"
            type="password"
            autoComplete="off"
            value={ai.openaiKey}
            placeholder="sk-..."
            onChange={(event) => onChange({ ...ai, openaiKey: event.target.value })}
          />
        </Field>
      )}

      <Field label="모델 이름 (선택)" hint="비우면 기본 모델을 씁니다">
        <input
          className="input input--mono"
          value={ai.model}
          placeholder={ai.provider === 'gemini' ? 'gemini-2.5-flash' : 'gpt-4o-mini'}
          onChange={(event) => onChange({ ...ai, model: event.target.value })}
        />
      </Field>

      <div className="inlineRow">
        <button
          type="button"
          className="btn btn--line"
          onClick={() => {
            onChange({ ...ai, geminiKey: '', openaiKey: '', model: '' });
            onNotice('저장된 키를 지웠어요. 이제 로컬 모드로 동작합니다.', 'ok');
          }}
        >
          저장된 키 지우기
        </button>
        <span className="inlineRow__hint">키는 이 브라우저 저장소에만 남고 서버로 보내지 않습니다.</span>
      </div>

      <div className="settings__env">
        <h3>이 브라우저에서 되는 것</h3>
        <ul>
          <li>
            <span>영상 녹화 (MediaRecorder)</span>
            <strong>{recordingSupported() ? '지원' : '미지원'}</strong>
          </li>
          <li>
            <span>목소리 미리듣기 (Web Speech)</span>
            <strong>{ttsSupported() ? '지원' : '미지원'}</strong>
          </li>
          <li>
            <span>인물 보관함 (localStorage)</span>
            <strong>지원</strong>
          </li>
        </ul>
        <p className="hint">
          사파리·크롬 최신 버전에서 MP4가 안 되면 WebM으로 저장됩니다. 인스타그램 업로드 전에 재생을 한 번
          확인해 주세요.
        </p>
      </div>
    </div>
  );
}
