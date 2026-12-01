/** Account.tsx — 계정·AI 설정 */
import { useEffect, useState } from 'react';
import { useStore } from '../store';
import { RENDER_MODES, TONES, type RenderMode, type ToneId } from '../data/styles';
import { CHIRP_VOICES, aacWorks } from '../lib/tts';
import { Icon } from '../icons';

export function Account() {
  const { p, set } = useStore();
  const [notify, setNotify] = useState(true);
  const [digest, setDigest] = useState(false);
  const [saved, setSaved] = useState(false);
  const [aac, setAac] = useState<boolean | null>(null);

  useEffect(() => {
    let alive = true;
    void aacWorks().then((ok) => {
      if (alive) setAac(ok);
    });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="main-inner">
      <div className="page-head">
        <h2>계정·AI 설정</h2>
        <p>계정 정보와 기본 AI 동작을 정합니다.</p>
      </div>

      <div className="two-col">
        <section className="card card-pad">
          <b style={{ fontSize: 13.5 }}>계정</b>
          <div className="line-item" style={{ marginTop: 8 }}>
            <span
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                background: '#eef2e7',
                display: 'grid',
                placeItems: 'center',
                color: '#2e4a3b',
                fontWeight: 700,
              }}
            >
              나
            </span>
            <div className="grow">
              <b>김나윤</b>
              <span>@nanada730 · 카카오 로그인</span>
            </div>
            <span className="badge hold">Free 플랜</span>
          </div>
          <div className="side-meta" style={{ paddingTop: 10 }}>
            <div className="kv">
              이번 달 이미지 생성<b>128 / 300</b>
            </div>
            <div className="kv">
              이번 달 영상 생성<b>24 / 50</b>
            </div>
          </div>
          <div className="progress" style={{ marginTop: 10 }}>
            <i style={{ width: '42%' }} />
          </div>
          <p className="help" style={{ marginTop: 6 }}>
            무료 플랜은 매달 300장·50편까지 만들 수 있습니다. 다음 갱신일은 12월 16일입니다.
          </p>
        </section>

        <section className="card card-pad">
          <b style={{ fontSize: 13.5 }}>AI 기본값</b>
          <div className="field" style={{ marginTop: 10 }}>
            <span className="label">기본 표현 방식</span>
            <select
              className="input"
              value={p.renderMode}
              onChange={(e) => set({ renderMode: e.target.value as RenderMode })}
            >
              {RENDER_MODES.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <span className="label">기본 말투</span>
            <select className="input" value={p.tone} onChange={(e) => set({ tone: e.target.value as ToneId, lines: null })}>
              {TONES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} · {t.desc}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <span className="label">알림</span>
            <div className="row" style={{ gap: 8 }}>
              <button className={`toggle ${notify ? 'on' : ''}`} onClick={() => setNotify((v) => !v)} />
              <span className="help">주문·환불 요청이 들어오면 알립니다.</span>
            </div>
            <div className="row" style={{ gap: 8 }}>
              <button className={`toggle ${digest ? 'on' : ''}`} onClick={() => setDigest((v) => !v)} />
              <span className="help">매주 월요일 판매 요약을 보냅니다.</span>
            </div>
          </div>
          <div className="row" style={{ marginTop: 4 }}>
            <button
              className="btn btn-dark"
              onClick={() => {
                setSaved(true);
                window.setTimeout(() => setSaved(false), 1600);
              }}
            >
              저장
            </button>
            {saved && (
              <span className="help ok">
                <Icon name="check" size={13} /> 저장했습니다
              </span>
            )}
          </div>
        </section>
      </div>

      <section className="card card-pad">
        <div className="row">
          <b style={{ fontSize: 13.5 }}>목소리 · Google Cloud TTS</b>
          <span className="spacer" />
          <span className={`badge ${p.ttsProvider === 'google' && p.ttsKey ? 'ok' : 'hold'}`}>
            {p.ttsProvider === 'google' ? (p.ttsKey ? '연결됨' : '키 필요') : '브라우저 음성'}
          </span>
        </div>
        <p className="help" style={{ marginTop: 4 }}>
          릴스 MP4에 담기는 목소리입니다. Google Chirp 3: HD는 월 100만 자까지 무료(40초 릴스 약 4,000편)이고,
          넘으면 편당 10원 정도입니다. 키는 이 브라우저에만 저장되고 코드·저장소에는 들어가지 않습니다.
        </p>
        <div className="two-col" style={{ marginTop: 10 }}>
          <div>
            <div className="field">
              <span className="label">목소리 방식</span>
              <select
                className="input"
                value={p.ttsProvider}
                onChange={(e) => set({ ttsProvider: e.target.value as 'google' | 'browser' })}
              >
                <option value="google">Google Chirp 3 HD (AI 목소리 · MP4에 담김)</option>
                <option value="browser">브라우저 한국어 음성 (미리듣기만)</option>
              </select>
            </div>
            <div className="field">
              <span className="label">Google Cloud TTS API 키</span>
              <input
                className="input"
                type="password"
                value={p.ttsKey}
                placeholder="AIza…"
                onChange={(e) => set({ ttsKey: e.target.value })}
              />
              <span className="help">
                키에는 Text-to-Speech API만 허용하고, HTTP 리퍼러를 nanada730.github.io로 제한하세요.
              </span>
            </div>
          </div>
          <div>
            <div className="field">
              <span className="label">음성</span>
              <select className="input" value={p.ttsVoice} onChange={(e) => set({ ttsVoice: e.target.value })}>
                {CHIRP_VOICES.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label} · {v.note}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <span className="label">말 속도 · {p.ttsRate.toFixed(2)}배</span>
              <input
                type="range"
                min={0.7}
                max={1.3}
                step={0.02}
                value={p.ttsRate}
                onChange={(e) => set({ ttsRate: Number(e.target.value) })}
              />
              <span className={`help ${aac === false ? 'warn' : ''}`}>
                {aac === null
                  ? '이 브라우저의 오디오 인코딩을 확인하고 있어요…'
                  : aac
                    ? '이 브라우저는 AAC 인코딩이 되어 목소리를 담은 MP4를 만들 수 있어요.'
                    : '이 브라우저는 AAC 인코딩이 안 됩니다. Chrome 또는 Safari 최신 버전을 쓰세요.'}
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="card card-pad">
        <div className="row">
          <b style={{ fontSize: 13.5 }}>연결된 계정</b>
          <span className="spacer" />
          <span className="muted tiny">필요할 때만 연결합니다</span>
        </div>
        <div className="line-item">
          <Icon name="fb" size={16} />
          <div className="grow">
            <b>Meta · 인스타그램</b>
            <span>광고·릴스 교차 게시</span>
          </div>
          <button className="btn" onClick={() => set({ tab: 'meta' })}>
            연결하기
          </button>
        </div>
        <div className="line-item">
          <Icon name="doc" size={16} />
          <div className="grow">
            <b>정산 계좌</b>
            <span>정산 관리 오픈 시 등록</span>
          </div>
          <span className="badge hold">준비 중</span>
        </div>
      </section>
    </div>
  );
}
