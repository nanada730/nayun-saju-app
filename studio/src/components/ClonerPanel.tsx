/**
 * ClonerPanel.tsx — 「🔥 터진 영상 복제기」.
 * 인스타 릴스·유튜브 쇼츠·틱톡 주소에서 제목·설명·자막을 최대한 뽑고,
 * 막히면 정직하게 알린 뒤 붙여넣기 + 인기 대사 프리셋으로 이어 줍니다.
 * 뽑은 대사는 후킹 → 본론 3~5컷 → 댓글 CTA로 자동 분해되어 릴스 편집기로 넘어갑니다.
 */
import { useCallback, useMemo, useState } from 'react';
import {
  HOOK_PRESETS,
  decomposeScript,
  detectPlatform,
  extractReel,
  keywordOf,
  linesFromDecomposed,
  linesFromPreset,
  type ExtractResult,
} from '../lib/cloner';
import { CTA_TEMPLATES, ctaTemplate, type ReelEdit } from '../lib/editor';

const PLATFORM_LABEL: Record<string, string> = {
  youtube: '유튜브 쇼츠',
  instagram: '인스타 릴스',
  tiktok: '틱톡',
  unknown: '주소 확인 필요',
};

export function ClonerPanel({
  onUseScript,
  onNotice,
  edit,
}: {
  onUseScript: (payload: { lines: string[]; hook: string; keyword: string; templateId: string; source: string }) => void;
  onNotice: (message: string, tone?: 'ok' | 'warn') => void;
  edit: ReelEdit;
}) {
  const [url, setUrl] = useState('');
  const [text, setText] = useState('');
  const [result, setResult] = useState<ExtractResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [sourceLabel, setSourceLabel] = useState('');
  const [draft, setDraft] = useState<{ hook: string; body: string[]; cta: string }>({ hook: '', body: [], cta: '' });
  const [templateId, setTemplateId] = useState(edit.cta.templateId);
  const [keyword, setKeyword] = useState(edit.cta.keyword);

  const platform = detectPlatform(url);
  const hasDraft = draft.hook.trim().length > 0;

  const applyText = useCallback((value: string, label: string) => {
    setText(value);
    const parts = decomposeScript(value);
    setDraft({ hook: parts.hook, body: parts.body, cta: parts.cta });
    if (parts.cta) {
      const word = keywordOf(parts.cta, '복권');
      setKeyword(word);
    }
    setSourceLabel(label);
  }, []);

  const handleExtract = useCallback(async () => {
    if (!url.trim()) {
      onNotice('복제할 영상 주소를 먼저 넣어 주세요.', 'warn');
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const data = await extractReel(url);
      setResult(data);
      const usable = (data.transcript || data.description || '').trim();
      if (data.ok && usable) {
        applyText(usable, [data.title, data.author].filter(Boolean).join(' · '));
        onNotice(
          data.transcriptSource === 'captions'
            ? '자막을 뽑았어요. 후킹·본론·CTA로 나눠 뒀습니다.'
            : '제목·설명에서 대사를 뽑았어요. 자막이 없는 영상은 설명글로 대신합니다.',
          'ok',
        );
      } else if (usable) {
        applyText(usable, [data.title, data.author].filter(Boolean).join(' · '));
        onNotice(data.note || '자막은 막혀서 설명글만 가져왔어요.', 'warn');
      } else {
        onNotice(data.note || '이 주소에서는 대사를 가져오지 못했어요. 아래에 직접 붙여넣어 주세요.', 'warn');
      }
    } finally {
      setLoading(false);
    }
  }, [applyText, onNotice, url]);

  const usePreset = (presetId: string) => {
    const preset = HOOK_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    const parts = decomposeScript(linesFromPreset(preset).join(' '));
    setDraft({ hook: preset.hook, body: [...preset.body], cta: preset.cta });
    setText(linesFromPreset(preset).join('\n'));
    setSourceLabel(`프리셋 · ${preset.label}`);
    setKeyword(keywordOf(preset.cta, '복권'));
    onNotice(`‘${preset.label}’ 문법을 불러왔어요. 내 캐릭터로 바로 만들 수 있어요.`, 'ok');
    void parts;
  };

  const lines = useMemo(() => {
    const built = linesFromDecomposed({ hook: draft.hook, body: draft.body, cta: draft.cta, hasCta: Boolean(draft.cta) }, ctaTemplate(templateId)(keyword));
    return built;
  }, [draft, templateId, keyword]);

  const handleUse = () => {
    if (!hasDraft) {
      onNotice('후킹 대문글을 먼저 채워 주세요.', 'warn');
      return;
    }
    onUseScript({
      lines,
      hook: draft.hook,
      keyword: keyword.trim() || '복권',
      templateId,
      source: sourceLabel || '직접 붙여넣기',
    });
    onNotice(`대사 ${lines.length}컷을 릴스 편집기에 올렸어요. 표정과 자막만 다듬으면 됩니다.`, 'ok');
  };

  return (
    <div className="cloner">
      <section className="cloner__hero">
        <div>
          <span className="cloner__eyebrow">VIRAL CLONER · 대사 복제 → 내 캐릭터</span>
          <h2>
            터진 영상의 <b>대사</b>만 가져와
            <br />
            내 사주 캐릭터로 다시 찍어요.
          </h2>
          <p>
            릴스·쇼츠·틱톡 주소를 넣으면 제목·설명·자막을 최대한 뽑아 <b>후킹 → 본론 3~5컷 → 댓글 CTA</b>로
            나눠 줍니다. 막힌 영상은 붙여넣기와 인기 대사 프리셋으로 바로 이어집니다.
          </p>
        </div>
        <span className="cloner__flame" aria-hidden="true">
          🔥
        </span>
      </section>

      <section className="cloner__url">
        <div className="cloner__urlRow">
          <input
            className="input input--lg"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://www.instagram.com/reel/... · https://youtube.com/shorts/... · https://www.tiktok.com/@.../video/..."
            aria-label="복제할 영상 주소"
            onKeyDown={(event) => {
              if (event.key === 'Enter') void handleExtract();
            }}
          />
          <button type="button" className="btn btn--ink" onClick={() => void handleExtract()} disabled={loading}>
            {loading ? '뽑는 중…' : '대사 뽑기'}
          </button>
        </div>
        <div className="cloner__urlMeta">
          <span className={`tag${platform === 'unknown' ? '' : ' tag--on'}`}>{PLATFORM_LABEL[platform]}</span>
          <span className="hint">
            유튜브는 자막 → 제목·설명 순서로, 인스타·틱톡은 공개 메타데이터까지 시도합니다. 로그인·비공개 영상은 가져올 수 없어요.
          </span>
        </div>
      </section>

      {result ? (
        <section className={`cloner__result${result.ok ? ' is-ok' : ' is-warn'}`}>
          <div className="cloner__resultHead">
            <strong>{result.ok ? '가져왔어요' : '여기까지 가져왔어요'}</strong>
            <span className="tag">{result.transcriptSource === 'captions' ? '자막 추출' : result.transcriptSource === 'description' ? '설명글 추출' : '메타데이터만'}</span>
          </div>
          {result.title ? <p className="cloner__resultTitle">{result.title}</p> : null}
          {result.author ? <p className="hint">@{result.author}</p> : null}
          {result.note ? <p className="cloner__note">{result.note}</p> : null}
          {result.thumbnail ? <img className="cloner__thumb" src={result.thumbnail} alt="" /> : null}
        </section>
      ) : null}

      <section className="cloner__paste">
        <div className="cloner__pasteHead">
          <h3>대사 직접 붙여넣기</h3>
          <span className="hint">자막이 막힌 영상은 여기에 대사를 붙여넣으면 똑같이 분해됩니다.</span>
        </div>
        <textarea
          className="input cloner__textarea"
          rows={5}
          value={text}
          onChange={(event) => applyText(event.target.value, '직접 붙여넣기')}
          placeholder={'예) 이번 달에 이거 하면 진짜 큰일 나요. 사주에 물이 두 개인 사람이 요즘 유독… 댓글에 복권 남기면 링크 보내드려요.'}
        />
      </section>

      <section className="cloner__presets">
        <div className="cloner__presetHead">
          <h3>🔥 지금 터지는 대사 프리셋 5종</h3>
          <span className="hint">사주 릴스에서 실제로 반복되는 문법만 골랐어요.</span>
        </div>
        <div className="cloner__presetGrid">
          {HOOK_PRESETS.map((preset) => (
            <button key={preset.id} type="button" className="presetCard" onClick={() => usePreset(preset.id)}>
              <span className="presetCard__from">{preset.from}</span>
              <strong>{preset.hook}</strong>
              <span className="presetCard__body">{preset.body[0]}</span>
              <em>이 대사로 시작 →</em>
            </button>
          ))}
        </div>
      </section>

      {hasDraft ? (
        <section className="cloner__decomp">
          <div className="cloner__decompHead">
            <h3>대사 분해 결과</h3>
            <span className="tag">{lines.length}컷</span>
            {sourceLabel ? <span className="hint">{sourceLabel}</span> : null}
          </div>

          <label className="decomp__hook">
            <span>후킹 대문글</span>
            <input
              className="input input--lg"
              value={draft.hook}
              maxLength={60}
              onChange={(event) => setDraft((prev) => ({ ...prev, hook: event.target.value }))}
            />
          </label>

          <div className="decomp__body">
            <span className="decomp__label">본론 컷 ({draft.body.length})</span>
            {draft.body.map((line, i) => (
              <div className="decomp__line" key={`${i}-${line.slice(0, 6)}`}>
                <span className="decomp__no">{i + 1}</span>
                <input
                  className="input"
                  value={line}
                  onChange={(event) =>
                    setDraft((prev) => ({ ...prev, body: prev.body.map((value, idx) => (idx === i ? event.target.value : value)) }))
                  }
                />
                <button
                  type="button"
                  className="decomp__remove"
                  onClick={() => setDraft((prev) => ({ ...prev, body: prev.body.filter((_, idx) => idx !== i) }))}
                  aria-label="이 컷 빼기"
                >
                  ×
                </button>
              </div>
            ))}
            <button
              type="button"
              className="btn btn--line"
              onClick={() => setDraft((prev) => ({ ...prev, body: [...prev.body, '새 대사 컷을 적어 주세요'] }))}
            >
              + 컷 추가
            </button>
          </div>

          <div className="decomp__cta">
            <span className="decomp__label">댓글 CTA</span>
            <div className="decomp__ctaRow">
              <input
                className="input"
                value={keyword}
                maxLength={20}
                onChange={(event) => setKeyword(event.target.value)}
                placeholder="복권"
                aria-label="댓글 키워드"
              />
              <select className="input" value={templateId} onChange={(event) => setTemplateId(event.target.value)} aria-label="CTA 문구">
                {CTA_TEMPLATES.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.build(keyword || '복권')}
                  </option>
                ))}
              </select>
            </div>
            <p className="hint">
              {draft.cta ? `원본 CTA: “${draft.cta}” · 위 문구로 바꿔 씁니다.` : '원본에 CTA가 없어 새로 붙였습니다.'}
            </p>
          </div>

          <div className="cloner__use">
            <button type="button" className="btn btn--ink btn--lg" onClick={handleUse}>
              🎬 이 대사로 바로 영상 만들기
            </button>
            <span className="hint">내 캐릭터·목소리·표정으로 9:16 토킹 릴스 편집기에 바로 올라갑니다.</span>
          </div>
        </section>
      ) : null}

      <section className="cloner__notes">
        <h3>정직한 안내</h3>
        <ul>
          <li>유튜브: 공개 영상의 제목·설명·자막(있을 때)까지 뽑습니다. 자동 자막이 꺼진 영상은 설명글로 대신합니다.</li>
          <li>인스타그램·틱톡: 로그인 없이 열리는 공개 메타데이터까지만 됩니다. 영상 안의 대사는 붙여넣기로 받습니다.</li>
          <li>남의 대사를 그대로 올리면 저작권 문제가 될 수 있어요. 구조만 참고하고 문장은 내 말투로 바꿔 쓰세요.</li>
          <li>가져온 대사는 이 브라우저 밖으로 나가지 않습니다.</li>
        </ul>
      </section>
    </div>
  );
}
