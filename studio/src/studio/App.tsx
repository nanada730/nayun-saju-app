import { useCallback, useEffect, useMemo, useState } from 'react';
import CardStage from './components/CardStage';
import Editor from './components/Editor';
import SajuForm from './components/SajuForm';
import TextStage from './components/TextStage';
import VideoStage from './components/VideoStage';
import { buildPack } from './lib/compose';
import { CATEGORIES, categoryOf, topicOf, topicsOf, TOPICS } from './lib/catalog';
import { DEFAULT_INPUT, computeSummary } from './lib/chart';
import { loadFonts } from './render/fonts';
import { bannedIn, packText, APP_URL, HANDLE } from './lib/text-rules';
import type { BirthInput } from './lib/engine';
import type { CategoryId, ChartSummary, ContentPack, Scene, Slide } from './lib/types';

type Tab = 'video' | 'card' | 'text';

const FIRST_TOPIC = 'LOVE-01';

export default function App() {
  const [category, setCategory] = useState<CategoryId>('love');
  const [topicId, setTopicId] = useState(FIRST_TOPIC);
  const [birth, setBirth] = useState<BirthInput>({ ...DEFAULT_INPUT, gender: 'female' });
  const [chart, setChart] = useState<ChartSummary | null>(null);
  const [pack, setPack] = useState<ContentPack>(() => buildPack(topicOf(FIRST_TOPIC)!, null));
  const [tab, setTab] = useState<Tab>('video');
  const [showSaju, setShowSaju] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [fontReady, setFontReady] = useState(false);

  useEffect(() => {
    void loadFonts().then(() => setFontReady(true));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const apply = useCallback(
    (nextTopic: string, nextChart: ChartSummary | null) => {
      const topic = topicOf(nextTopic);
      if (!topic) return;
      setTopicId(nextTopic);
      setPack(buildPack(topic, nextChart));
    },
    [],
  );

  const pickCategory = (id: CategoryId) => {
    setCategory(id);
    const first = topicsOf(id)[0];
    if (first) {
      const nextChart = chart ? computeSummary(birth, id) : null;
      setChart(nextChart);
      apply(first.id, nextChart);
    }
  };

  const pickTopic = (id: string) => {
    apply(id, chart);
  };

  const shuffle = () => {
    const pool = TOPICS.filter((t) => t.id !== topicId);
    const next = pool[Math.floor(Math.random() * pool.length)];
    setCategory(next.categoryId);
    // 카테고리가 바뀌면 명식 문장도 그 카테고리 기준으로 다시 계산합니다.
    const nextChart = chart ? computeSummary(birth, next.categoryId) : null;
    setChart(nextChart);
    apply(next.id, nextChart);
    setToast(`「${next.title}」로 바꿨어요`);
  };

  const applySaju = () => {
    try {
      const summary = computeSummary(birth, category);
      setChart(summary);
      apply(topicId, summary);
      setToast('내 사주를 반영했어요');
    } catch (e) {
      setToast(`사주를 계산하지 못했어요: ${(e as Error).message}`);
    }
  };

  const clearSaju = () => {
    setChart(null);
    apply(topicId, null);
    setToast('팩 문구로 돌아갔어요');
  };

  const onScene = (index: number, patch: Partial<Scene>) => {
    setPack((p) => ({
      ...p,
      scenes: p.scenes.map((s, i) => (i === index ? { ...s, ...patch } : s)),
    }));
  };

  const onSlide = (index: number, patch: Partial<Slide>) => {
    setPack((p) => ({
      ...p,
      slides: p.slides.map((s, i) => (i === index ? { ...s, ...patch } : s)),
    }));
  };

  const onText = (field: 'thread' | 'instagram' | 'blog', value: string) => {
    setPack((p) => ({ ...p, [field]: value }));
  };

  const resetPack = () => {
    apply(topicId, chart);
    setToast('처음 문구로 되돌렸어요');
  };

  const topics = useMemo(() => topicsOf(category), [category]);
  const cat = categoryOf(category);
  const banned = useMemo(() => bannedIn(packText(pack)), [pack]);

  return (
    <div className="app" style={{ ['--accent' as string]: cat.accent[0], ['--accent2' as string]: cat.accent[1] }}>
      <header className="top">
        <a className="top__brand" href={APP_URL} target="_blank" rel="noreferrer">
          <span className="top__name">해무리</span>
          <span className="top__sub">콘텐츠 스튜디오</span>
        </a>
        <div className="top__right">
          <span className="top__handle">{HANDLE}</span>
          <a className="btn btn--ghost btn--sm" href="./index.html">✦ AI 컨셉 빌더</a>
          <a className="btn btn--ghost btn--sm" href={APP_URL} target="_blank" rel="noreferrer">사주 앱 열기</a>
        </div>
      </header>

      <section className="hero">
        <p className="hero__kicker">한 번 고르면 끝</p>
        <h1>
          릴스 · 카드뉴스 · 글이<br />
          <span>한 번에</span> 나와요
        </h1>
        <p className="hero__desc">
          사주 5대 카테고리 20주제. 주제를 누르면 세로 영상(9:16), 인스타 카드 5장, 스레드·블로그 글이
          바로 만들어져요. 설치 없이 폰에서도 그대로.
        </p>
      </section>

      <section className="picker">
        <div className="picker__head">
          <h2><span className="step">1</span> 카테고리</h2>
          <span className="picker__hint">{topics.length}개 주제 · 팩 문구 그대로</span>
        </div>
        <div className="chips" role="tablist" aria-label="카테고리">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={c.id === category}
              className={`chip ${c.id === category ? 'on' : ''}`}
              style={{ ['--chip' as string]: c.accent[0] }}
              onClick={() => pickCategory(c.id)}
            >
              <span className="chip__emoji">{c.emoji}</span>
              <span className="chip__label">{c.label}</span>
              <span className="chip__hint">{c.hint}</span>
            </button>
          ))}
        </div>

        <div className="picker__head">
          <h2><span className="step">2</span> 주제</h2>
          <button type="button" className="btn btn--ghost btn--sm" onClick={shuffle}>🎲 다른 주제 뽑기</button>
        </div>
        <div className="topics">
          {topics.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`topic ${t.id === topicId ? 'on' : ''}`}
              onClick={() => pickTopic(t.id)}
            >
              <span className="topic__id">{t.id}</span>
              <span className="topic__title">{t.title}</span>
              <span className="topic__purpose">{t.purpose}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="sajuSection">
        <button type="button" className="sajuSection__toggle" onClick={() => setShowSaju((v) => !v)}>
          <span className="step">3</span>
          <span className="sajuSection__label">
            맞춤 사주 {chart ? `· ${chart.dayPillar} 적용 중` : '(선택)'}
          </span>
          <span className="sajuSection__chev">{showSaju ? '접기' : '열기'}</span>
        </button>
        {showSaju && (
          <div className="sajuSection__body">
            <p className="note">
              생년월일을 넣으면 만세력으로 명식을 계산해서, 같은 주제라도 <strong>내 일주·오행·십성·대운</strong>이
              들어간 카드와 자막으로 바뀌어요. 넣지 않으면 팩 문구 그대로 나와요.
            </p>
            <SajuForm
              value={birth}
              chart={chart}
              onChange={setBirth}
              onApply={applySaju}
              onClear={clearSaju}
            />
          </div>
        )}
      </section>

      <section className="studio">
        <div className="stage">
          <div className="tabs" role="tablist" aria-label="산출물">
            <button type="button" role="tab" aria-selected={tab === 'video'} className={tab === 'video' ? 'on' : ''} onClick={() => setTab('video')}>
              🎬 릴스·쇼츠
            </button>
            <button type="button" role="tab" aria-selected={tab === 'card'} className={tab === 'card' ? 'on' : ''} onClick={() => setTab('card')}>
              🖼 카드뉴스
            </button>
            <button type="button" role="tab" aria-selected={tab === 'text'} className={tab === 'text' ? 'on' : ''} onClick={() => setTab('text')}>
              ✍️ 글·캡션
            </button>
          </div>

          <div className="stage__title">
            <h2>{pack.id} · {pack.title}</h2>
            <span className="stage__meta">
              {pack.chart ? `맞춤 사주 반영 · ${pack.chart.badge}` : '팩 문구'}
              {banned.length > 0 && <em className="warn"> · 금지어 {banned.join(', ')}</em>}
            </span>
          </div>

          {!fontReady && <p className="loading">폰트 불러오는 중…</p>}

          {tab === 'video' && <VideoStage pack={pack} onToast={setToast} />}
          {tab === 'card' && <CardStage pack={pack} onToast={setToast} />}
          {tab === 'text' && <TextStage pack={pack} onChange={onText} onToast={setToast} />}
        </div>

        <aside className="side">
          <Editor pack={pack} onScene={onScene} onSlide={onSlide} onReset={resetPack} />
          <div className="howto">
            <h3>이렇게 쓰면 돼요</h3>
            <ol>
              <li>영상은 <strong>영상 저장</strong> 후 릴스에 올리고, 대본을 TTS로 입혀도 돼요.</li>
              <li>카드는 <strong>5장 모두 저장</strong> → 인스타에 1장씩 순서대로.</li>
              <li>스레드·캡션·블로그는 <strong>복사</strong>해서 바로 붙여 넣기.</li>
              <li>마음에 안 드는 문장은 오른쪽 편집기에서 고치면 미리보기에 바로 반영돼요.</li>
            </ol>
            <p className="note">
              금지어(적중·소름·대박·액운 등)는 자동으로 검사해요. 지금 이 콘텐츠는{' '}
              {banned.length ? <b className="warn">확인이 필요해요</b> : <b className="ok">0건</b>}.
            </p>
          </div>
        </aside>
      </section>

      <footer className="foot">
        <span>해무리 콘텐츠 스튜디오 · 무료 · 설치 없음</span>
        <span>입력한 생년월일은 브라우저 안에서만 계산되고 저장되지 않아요</span>
        <a href={APP_URL} target="_blank" rel="noreferrer">{APP_URL.replace('https://', '')}</a>
      </footer>

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
