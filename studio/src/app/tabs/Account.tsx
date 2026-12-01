/** Account.tsx — 계정·AI 설정 */
import { useState } from 'react';
import { useStore } from '../store';
import { RENDER_MODES, TONES, type RenderMode, type ToneId } from '../data/styles';
import { Icon } from '../icons';

export function Account() {
  const { p, set } = useStore();
  const [notify, setNotify] = useState(true);
  const [digest, setDigest] = useState(false);
  const [saved, setSaved] = useState(false);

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
