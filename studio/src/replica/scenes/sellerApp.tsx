/**
 * sellerApp.tsx — 녹화본에 나온 판매자용 앱 화면(왼쪽 메뉴 · 가운데 설정 · 오른쪽 미리보기).
 * 장면마다 설정 단계만 바뀌고 앱의 생김새는 그대로입니다.
 */
import { BRAND, MEDIA } from '../config';
import { asset } from '../../lib/base';
import { BellIcon } from '../brand';
import type { AppStep } from '../script';

function Icon({ name }: { name: 'box' | 'spark' | 'layers' | 'check' | 'cart' | 'coin' | 'fb' | 'meta' | 'gear' }) {
  const paths: Record<string, string> = {
    box: 'M4 8.5 12 4l8 4.5v7L12 20l-8-4.5v-7Z M4 8.5 12 13l8-4.5 M12 13v7',
    spark: 'M12 3.5 13.7 9l5.5 1.7-5.5 1.7L12 18l-1.7-5.6L4.8 10.7 10.3 9 12 3.5Z',
    layers: 'M12 4 3.5 8.5 12 13l8.5-4.5L12 4Z M3.5 12.5 12 17l8.5-4.5 M3.5 16.5 12 21l8.5-4.5',
    check: 'M4 8.5 12 4l8 4.5v7L12 20l-8-4.5v-7Z M8.6 11.6l2.4 2.4 4.4-4.6',
    cart: 'M3 5h2.2l2.3 9.5h9.7L19 8H6.2 M9 19a1.3 1.3 0 1 0 0-.1Z M17 19a1.3 1.3 0 1 0 0-.1Z',
    coin: 'M12 4c4.4 0 8 1.6 8 3.4S16.4 11 12 11 4 9.2 4 7.4 7.6 4 12 4Z M4 7.4v4.2c0 1.8 3.6 3.4 8 3.4s8-1.6 8-3.4V7.4 M4 11.6v4.2c0 1.8 3.6 3.4 8 3.4s8-1.6 8-3.4v-4.2',
    fb: 'M15 4h-2.4A4.6 4.6 0 0 0 8 8.6V11H6v3h2v6h3v-6h2.6l.4-3H11V8.6c0-.9.5-1.6 1.6-1.6H15V4Z',
    meta: 'M4 15c0-4 2-8 4-8s3 5 4 5 2-5 4-5 4 4 4 8-1.6 5-3 5-2.4-1.4-3.4-4c-1 2.6-2 4-3.6 4S4 17.4 4 15Z',
    gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z M19 12a7 7 0 0 0-.2-1.4l2-1.5-2-3.4-2.3 1a7 7 0 0 0-2.4-1.4L13.6 3H10.4L10 5.3a7 7 0 0 0-2.4 1.4l-2.3-1-2 3.4 2 1.5A7 7 0 0 0 5 12c0 .5.1 1 .2 1.4l-2 1.5 2 3.4 2.3-1a7 7 0 0 0 2.4 1.4l.4 2.3h3.2l.4-2.3a7 7 0 0 0 2.4-1.4l2.3 1 2-3.4-2-1.5c.1-.4.2-.9.2-1.4Z',
  };
  return (
    <svg className="sa-ico" viewBox="0 0 24 24" aria-hidden="true">
      <path d={paths[name]} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const CATEGORIES = [
  '전체',
  '사랑·연애',
  '이별·재회·다시 사랑',
  '결혼·부부·자녀',
  '직장·이직·커리어',
  '창업·1인사업·크리에이터',
  '육아·양육·자녀·가족',
  '부모·자녀·가족',
  '해외·이주·다문화',
  '나다움·마음·관계',
  '인생전환·재도전',
];

const CONCEPTS = [
  {
    tag: '관계-연애',
    title: '썸에서 연인으로 보살',
    body: [
      '썸으로 호감은 있지만 관계를 정하지 못한 성인',
      '첫인상만으로 잘 맞는 사람인지 판단하기 어려움',
      '썸의 호감 확인·관계에 대한 대화·편안한 연애의 시작',
    ],
    quote: '썸은 분위기는 있는데, 아직 우리 사이가 모호한가요?',
  },
  {
    tag: '사랑-연애',
    title: '소개팅 인연풀이 도사',
    body: [
      '소개팅에서 나와 맞는 상대를 만나고 싶은 성인',
      '첫 만남만으로 잘 맞는 사람인지 판단하기 어려움',
      '첫 만남의 대화·성격과 생활의 궁합·다음 만남의 기준',
    ],
    quote: '소개팅에서 무엇을 보면 나와 맞는 인연인지 알 수 있을까요?',
  },
  {
    tag: '관계-연애',
    title: '권태기 공감 해설',
    body: [
      '오래 만난 연인과의 권태기를 살펴보고 싶은 커플',
      '싸움은 없지만 설렘이 사라진 관계가 고민',
      '관계의 리듬·표현 방식의 차이·다시 말을 거는 법',
    ],
    quote: '설레이는 마음은 간데, 사랑을 표현하는 방식이 달라졌어요.',
  },
  {
    tag: '사랑-연애',
    title: '고백 타이밍 보살',
    body: [
      '마음을 전할 때와 방법을 고민하는 성인',
      '너무 빠르거나 늦게 고백할까 봐 망설임',
      '마음을 전할 준비·상대가 편안한 상황·어떤 답이든 존중하기',
    ],
    quote: '고백을 앞두고 있다면, 내 마음과 상대의 편안함을 함께 살펴봐요.',
  },
];

const STYLES = [
  { label: '차분한 정장', img: MEDIA.aiWoman1, pos: '50% 30%' },
  { label: '따뜻한 한복', img: MEDIA.aiWoman1, pos: '50% 45%' },
  { label: '밝은 캐주얼', img: MEDIA.aiWoman2, pos: '50% 35%' },
  { label: '단정한 셔츠', img: MEDIA.aiWoman2, pos: '50% 50%' },
];

const SWATCHES = ['#1F3B2E', '#7A1F2B', '#E2BE79', '#141B30', '#F3EDE2', '#8C5A2B', '#3E5C76', '#B23A48'];

export function SellerApp({ step, progress }: { step: AppStep; progress: number }) {
  return (
    <div className="sa">
      <div className="sa-deco" aria-hidden="true">
        <svg viewBox="0 0 220 90" className="sa-branch">
          <g fill="none" stroke="#7d4a3a" strokeWidth="1.6" strokeLinecap="round">
            <path d="M8 78c30-8 62-34 96-44 20-6 40-8 60-6" />
            <path d="M70 46c8-10 12-20 12-30" />
            <path d="M118 30c6-8 8-16 7-24" />
          </g>
          <g fill="#c9536b">
            <circle cx="150" cy="22" r="6" />
            <circle cx="162" cy="30" r="4.5" />
            <circle cx="140" cy="14" r="4" />
            <circle cx="84" cy="20" r="4.5" />
            <circle cx="96" cy="14" r="3.4" />
          </g>
        </svg>
        <span className="sa-bell">
          <BellIcon />
        </span>
      </div>

      <aside className="sa-side">
        <div className="sa-brand">
          <span className="sa-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M12 3l7 5.5V21H5V8.5L12 3Z" fill="#8d1f2a" />
              <path d="M12 8.6l3.4 2.6v5.2H8.6v-5.2L12 8.6Z" fill="#fff" />
            </svg>
          </span>
          <b>{BRAND.sellerName}</b>
          <span className="sa-pill">Seller</span>
        </div>

        <div className="sa-group">
          <p className="sa-group-title">상품</p>
          <div className="sa-item">
            <Icon name="box" /> 내 상품
          </div>
          <div className="sa-item sa-item-on">
            <Icon name="spark" /> AI 컨셉 만들기
          </div>
          <div className="sa-item">
            <Icon name="layers" /> 상품조합생성기
          </div>
          <div className="sa-item">
            <Icon name="layers" /> 사연 비교 검수
          </div>
        </div>

        <div className="sa-group">
          <p className="sa-group-title">판매</p>
          <div className="sa-item">
            <Icon name="cart" /> 주문 관리
          </div>
          <div className="sa-item">
            <Icon name="coin" /> 정산 관리 <span className="sa-soon">준비 중</span>
          </div>
        </div>

        <div className="sa-group">
          <p className="sa-group-title">마케팅</p>
          <div className="sa-item">
            <Icon name="fb" /> 페이스북 광고
          </div>
          <div className="sa-item">
            <Icon name="meta" /> 마케팅·Meta 설정
          </div>
        </div>

        <div className="sa-account">
          <p>김나윤님</p>
          <div className="sa-item">
            <Icon name="gear" /> 계정·AI 설정
          </div>
        </div>
      </aside>

      <main className="sa-main">{renderStep(step, progress)}</main>

      <section className="sa-preview">
        <header>
          <b>내 영상 미리보기</b>
          <span>새로 9:16</span>
        </header>
        <div className="sa-phone">
          <span className="sa-phone-tag">{previewTag(step)}</span>
          <PreviewBody step={step} progress={progress} />
        </div>
        <button className="sa-ghost">자막 넣기 보기</button>
      </section>

      <footer className="sa-foot">
        <span>목소리 생성을 만들면 릴스를 만들 수 있습니다.</span>
        <button className="sa-cta">{BRAND.ctaLabel}</button>
      </footer>
    </div>
  );
}

function previewTag(step: AppStep) {
  if (step === 'concept' || step === 'gender') return '컨셉트 릴스스트 · 아직 생성 전';
  if (step === 'color') return '컨셉트 릴스스트 · 색 반영';
  if (step === 'upload') return '내 전용 AI 사진 · 업로드 완료';
  if (step === 'style') return '내 전용 AI 사진 · 스타일 선택';
  return '내 전용 AI 사진 · 영상 생성 전';
}

function FaceAvatar() {
  return (
    <svg className="sa-face" viewBox="0 0 200 300" aria-hidden="true">
      <rect width="200" height="300" fill="#f4efe6" />
      <ellipse cx="100" cy="120" rx="86" ry="96" fill="#efe6d8" />
      <path d="M100 208c34 0 60 24 60 54v38H40v-38c0-30 26-54 60-54Z" fill="#7b5141" />
      <path d="M78 200h44l-22 34-22-34Z" fill="#f7efe1" />
      <path d="M100 176c-24 0-38-16-38-38v-18c0-24 17-40 38-40s38 16 38 40v18c0 22-14 38-38 38Z" fill="#f0c9a8" />
      <path d="M62 118c0-30 17-46 38-46s38 16 38 46c-8-14-20-20-38-20s-30 6-38 20Z" fill="#221c1a" />
      <circle cx="88" cy="126" r="3.4" fill="#221c1a" />
      <circle cx="112" cy="126" r="3.4" fill="#221c1a" />
      <path d="M92 148c5 4 11 4 16 0" fill="none" stroke="#b5796a" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

function PreviewBody({ step, progress }: { step: AppStep; progress: number }) {
  if (step === 'upload' || step === 'style' || step === 'generate') {
    const shown = step === 'generate' && progress > 0.75 ? MEDIA.aiWoman2 : MEDIA.aiWoman1;
    return <img className="sa-phone-img" src={asset(shown)} alt="" />;
  }
  if (step === 'color') {
    return (
      <div className="sa-phone-face sa-phone-tint">
        <FaceAvatar />
      </div>
    );
  }
  return (
    <div className="sa-phone-face">
      <FaceAvatar />
      <span className="sa-phone-hint">가상 인물 · 딜리스트로 예시</span>
    </div>
  );
}

function renderStep(step: AppStep, progress: number) {
  if (step === 'concept') {
    return (
      <>
        <div className="sa-card sa-saved">
          <div>
            <p className="sa-saved-title">사주 채널 · 컨셉</p>
            <p className="sa-saved-sub">아직 저장 전</p>
          </div>
          <div className="sa-saved-actions">
            <button>인물 저장</button>
            <button>새 인물 만들기</button>
            <a>보관함 3명 보기</a>
          </div>
        </div>
        <div className="sa-card">
          <p className="sa-sec">▼ 컨셉트 콘텐츠를 골라 주세요</p>
          <p className="sa-sec2">▼ 01 · 누구의 고민을 풀어 줄까요? · 310개 콘셉트</p>
          <p className="sa-desc">10개 카테고리로 30개 이상 준비했습니다. 한 사람의 구체적인 고민을 먼저 골라 보세요.</p>
          <div className="sa-chips">
            {CATEGORIES.map((c, i) => (
              <span key={c} className={i === 0 ? 'is-on' : i === 3 ? 'is-hover' : ''}>
                {c}
              </span>
            ))}
          </div>
          <div className="sa-search">대상·고민 검색</div>
        </div>
        <div className="sa-card">
          <div className="sa-concepts">
            {CONCEPTS.map((c) => (
              <article key={c.title} className="sa-concept">
                <p className="sa-concept-tag">{c.tag}</p>
                <h4>{c.title}</h4>
                {c.body.map((line) => (
                  <p key={line} className="sa-concept-body">
                    {line}
                  </p>
                ))}
                <p className="sa-concept-quote">“{c.quote}”</p>
              </article>
            ))}
          </div>
        </div>
      </>
    );
  }

  if (step === 'gender') {
    return (
      <>
        <div className="sa-card">
          <p className="sa-sec">▼ 성별·연령에 맞는 스타일을 골라 주세요</p>
          <p className="sa-desc">같은 고민이라도 말투와 사례가 달라집니다. 채널에 맞는 쪽을 골라 주세요.</p>
          <div className="sa-chiprow">
            <span className="sa-label">성별</span>
            <span className="sa-chip is-on">여성</span>
            <span className="sa-chip">남성</span>
          </div>
          <div className="sa-chiprow">
            <span className="sa-label">연령</span>
            <span className="sa-chip">20대</span>
            <span className="sa-chip is-on">30대</span>
            <span className="sa-chip">40대</span>
            <span className="sa-chip">50대+</span>
          </div>
        </div>
        <div className="sa-card">
          <div className="sa-grid4">
            {STYLES.map((s, i) => (
              <figure key={s.label} className={`sa-photo ${i === 1 ? 'is-on' : ''}`}>
                <img src={asset(s.img)} alt="" style={{ objectPosition: s.pos }} />
                <figcaption>{s.label}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </>
    );
  }

  if (step === 'color') {
    return (
      <>
        <div className="sa-card">
          <p className="sa-sec">▼ 채널에 쓸 색을 정해 주세요</p>
          <p className="sa-desc">브랜드 컬러를 그대로 쓰면 자막과 배경이 훨씬 자연스러워집니다.</p>
          <div className="sa-swatches">
            {SWATCHES.map((c, i) => (
              <span key={c} className={i === 2 ? 'is-on' : ''} style={{ background: c }} />
            ))}
          </div>
          <div className="sa-field">
            <span className="sa-label">브랜드 컬러</span>
            <span className="sa-input">#E2BE79</span>
          </div>
          <div className="sa-field">
            <span className="sa-label">배경 톤</span>
            <span className="sa-input">한지 아이보리 #F3EDE2</span>
          </div>
          <div className="sa-field">
            <span className="sa-label">자막 색</span>
            <span className="sa-input">먹청 #141B30</span>
          </div>
          <div className="sa-note">고른 색은 자막 바탕과 영상 배경에 함께 쓰입니다.</div>
        </div>
      </>
    );
  }

  if (step === 'upload') {
    return (
      <div className="sa-card">
        <p className="sa-sec">▼ 인물 사진을 올려 주세요</p>
        <p className="sa-desc">얼굴이 잘 보이는 정면 사진 한 장이면 충분합니다. JPG · PNG · 5MB 이하.</p>
        <div className="sa-drop">
          <span className="sa-drop-plus">＋</span>
          사진을 끌어다 놓거나 클릭해서 올리기
        </div>
        <div className="sa-files">
          <div className="sa-file">
            <img src={asset(MEDIA.aiWoman1)} alt="" />
            <div>
              <b>hanbok_front_01.jpg</b>
              <p>2.1MB · 얼굴 인식 완료</p>
            </div>
            <span className="sa-file-ok">✓</span>
          </div>
          <div className="sa-file sa-file-muted">
            <img src={asset(MEDIA.aiWoman2)} alt="" />
            <div>
              <b>profile_02.jpg</b>
              <p>1.4MB · 얼굴 인식 완료</p>
            </div>
            <span className="sa-file-ok">✓</span>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'style') {
    return (
      <div className="sa-card">
        <p className="sa-sec">▼ 인물 스타일을 골라 주세요</p>
        <p className="sa-desc">한복·정장·캐주얼 중 채널 분위기에 맞는 쪽을 고르면 됩니다.</p>
        <div className="sa-grid4">
          {STYLES.map((s, i) => (
            <figure key={s.label} className={`sa-photo ${i === 1 ? 'is-on' : ''}`}>
              <img src={asset(s.img)} alt="" style={{ objectPosition: s.pos }} />
              <figcaption>{s.label}</figcaption>
            </figure>
          ))}
        </div>
        <div className="sa-note">선택한 스타일은 다음 단계에서 그대로 이어집니다.</div>
      </div>
    );
  }

  const filled = Math.min(5, Math.floor(progress * 6));
  const emotions = ['기본', '웃음', '강조', '평온', '행복'];
  return (
    <div className="sa-card">
      <p className="sa-sec">▼ ai 인물을 만들고 있습니다</p>
      <p className="sa-desc">표정과 구도가 다른 인물을 여러 장 만듭니다. 완료된 표정은 다시 생성하지 않고 보관합니다.</p>
      <div className="sa-gen">
        {emotions.map((e, i) => {
          const ready = i < filled;
          return (
            <figure key={e} className={`sa-gen-tile ${i === 0 && filled > 0 ? 'is-on' : ''}`}>
              {ready ? (
                <img src={asset(i % 2 === 0 ? MEDIA.aiWoman1 : MEDIA.aiWoman2)} alt="" style={{ objectPosition: `50% ${30 + i * 6}%` }} />
              ) : (
                <span className="sa-gen-wait">준비 전</span>
              )}
              <figcaption>{ready ? e : '준비 전'}</figcaption>
            </figure>
          );
        })}
      </div>
      <div className="sa-progress">
        <span style={{ width: `${Math.round(progress * 100)}%` }} />
      </div>
      <p className="sa-status">
        {progress > 0.92 ? '생성 완료 · 마음에 드는 인물을 선택하세요' : '표정을 만들고 있습니다…'}
      </p>
      <div className="sa-pick">
        <span className="sa-label">선택한 인물</span>
        <span className="sa-pick-name">한복 · 웃는 표정</span>
        <span className="sa-pick-note">저장하면 내 인물 보관함에 들어갑니다.</span>
      </div>
    </div>
  );
}
