/** App.tsx — 사주의점 Seller 앱 골격 (상단 바 · 좌측 메뉴 · 가운데 화면 · 오른쪽 미리보기) */
import { useState } from 'react';
import type { ReactNode } from 'react';
import { useStore, type TabId } from './store';
import { Icon, Logo, PlumBranch } from './icons';
import { PreviewPanel } from './components/PreviewPanel';
import { ModalHost, type Modal } from './components/modals';
import { Studio } from './tabs/Studio';
import { Products } from './tabs/Products';
import { ComboMaker, ScriptReview } from './tabs/Maker';
import { Account } from './tabs/Account';
import { Ads, MetaSetup, Orders, Settlement } from './tabs/Sales';

type NavItem = { tab: TabId; label: string; icon: Parameters<typeof Icon>[0]['name']; badge?: string };

const NAV: { label: string; items: NavItem[] }[] = [
  {
    label: '상품',
    items: [
      { tab: 'products', label: '내 상품', icon: 'box' },
      { tab: 'studio', label: 'AI 상황 스튜디오', icon: 'spark' },
      { tab: 'combo', label: '상품조합생성기', icon: 'layers' },
      { tab: 'review', label: '사연 비교 검수', icon: 'layers2' },
    ],
  },
  {
    label: '판매',
    items: [
      { tab: 'orders', label: '주문 관리', icon: 'cart' },
      { tab: 'settle', label: '정산 관리', icon: 'coins', badge: '준비 중' },
    ],
  },
  {
    label: '마케팅',
    items: [
      { tab: 'ads', label: '페이스북 광고', icon: 'fb' },
      { tab: 'meta', label: '마케팅·Meta 설정', icon: 'meta' },
    ],
  },
];

const TITLES: Record<TabId, string> = {
  products: '내 상품',
  studio: 'AI 상황 스튜디오',
  combo: '상품조합생성기',
  review: '사연 비교 검수',
  orders: '주문 관리',
  settle: '정산 관리',
  ads: '페이스북 광고',
  meta: '마케팅·Meta 설정',
  account: '계정·AI 설정',
};

export default function App() {
  const { p, set } = useStore();
  const [modal, setModal] = useState<Modal>(null);
  const open = (m: Modal) => setModal(m);

  return (
    <div className="app">
      <header className="tb">
        <PlumBranch />
        <div className="tb-brand">
          <Logo />
          <span className="tb-name">사주의점</span>
          <span className="pill-seller">Seller</span>
        </div>
        <span className="tb-crumb">{TITLES[p.tab]}</span>
        <div className="tb-right">
          <button className="bell" aria-label="알림">
            <i />
            <Icon name="bell" size={19} />
          </button>
        </div>
      </header>

      <nav className="rail">
        {NAV.map((g) => (
          <div className="rail-group" key={g.label}>
            <p className="rail-label">{g.label}</p>
            {g.items.map((it) => (
              <button
                key={it.tab}
                className={`rail-item ${p.tab === it.tab ? 'on' : ''}`}
                onClick={() => set({ tab: it.tab })}
              >
                <Icon name={it.icon} size={18} />
                {it.label}
                {it.badge && <span className="soon">{it.badge}</span>}
              </button>
            ))}
          </div>
        ))}
        <div className="rail-account">
          <div className="rail-me">
            <b>김나윤님</b>
            <span>nanada730 · 카카오 로그인</span>
          </div>
          <button
            className={`rail-item ${p.tab === 'account' ? 'on' : ''}`}
            onClick={() => set({ tab: 'account' })}
          >
            <Icon name="gear" size={18} />
            계정·AI 설정
          </button>
        </div>
      </nav>

      <main className="main">
        {p.tab === 'studio' && <Studio open={open} />}
        {p.tab === 'products' && <Products />}
        {p.tab === 'combo' && <ComboMaker />}
        {p.tab === 'review' && <ScriptReview />}
        {p.tab === 'orders' && <Orders />}
        {p.tab === 'settle' && <Settlement />}
        {p.tab === 'ads' && <Ads />}
        {p.tab === 'meta' && <MetaSetup />}
        {p.tab === 'account' && <Account />}
      </main>

      {p.tab === 'studio' ? <PreviewPanel open={open} paused={!!modal} /> : <SideInfo tab={p.tab} />}

      <footer className="statusbar">
        <span className="dot" />
        <span>상황을 고르면 대본·자막·카드가 자동으로 만들어집니다.</span>
        <span className="spacer" />
        <b>자동 저장됨</b>
        <span>·</span>
        <span>세로 9:16</span>
      </footer>

      <ModalHost modal={modal} close={() => setModal(null)} />
    </div>
  );
}

function SideInfo({ tab }: { tab: TabId }) {
  const body: Record<TabId, ReactNode> = {
    products: (
      <>
        <div className="kpi-list">
          <div className="kpi">
            <Icon name="box" size={16} />
            <div>
              <b>판매 중</b>
              <span>등록한 상품</span>
            </div>
            <span className="num">0</span>
          </div>
          <div className="kpi">
            <Icon name="wallet" size={16} />
            <div>
              <b>이번 달 매출</b>
              <span>판매 시작 전</span>
            </div>
            <span className="num">0원</span>
          </div>
        </div>
        <div className="note-banner">
          <Icon name="spark" size={15} />
          <span>새 콘셉트를 상품으로 올리면 릴스·리포트가 자동으로 붙습니다.</span>
        </div>
      </>
    ),
    combo: (
      <>
        <div className="kpi-list">
          <div className="kpi">
            <Icon name="layers" size={16} />
            <div>
              <b>묶음 상품</b>
              <span>최대 3개까지</span>
            </div>
          </div>
        </div>
        <div className="note-banner">
          <Icon name="chart" size={15} />
          <span>여러 콘셉트를 묶으면 한 번에 여러 편을 파는 코스 상품이 됩니다.</span>
        </div>
      </>
    ),
    review: (
      <>
        <div className="kpi-list">
          <div className="kpi">
            <Icon name="doc" size={16} />
            <div>
              <b>검수 대기</b>
              <span>받은 사연 없음</span>
            </div>
            <span className="num">0</span>
          </div>
        </div>
        <div className="note-banner">
          <Icon name="check" size={15} />
          <span>민감 표현이 있는 사연은 반드시 상담 안내 문구를 함께 넣어 주세요.</span>
        </div>
      </>
    ),
    orders: (
      <>
        <div className="kpi-list">
          <div className="kpi">
            <Icon name="cart" size={16} />
            <div>
              <b>오늘 주문</b>
              <span>판매 시작 전</span>
            </div>
            <span className="num">0</span>
          </div>
          <div className="kpi">
            <Icon name="clock" size={16} />
            <div>
              <b>환불 요청</b>
              <span>24시간 내 답변</span>
            </div>
            <span className="num">0</span>
          </div>
        </div>
      </>
    ),
    settle: (
      <>
        <div className="note-banner">
          <Icon name="clock" size={15} />
          <span>정산 관리는 준비 중입니다. 판매가 시작되면 정산 기록이 쌓입니다.</span>
        </div>
        <div className="kpi-list">
          <div className="kpi">
            <Icon name="wallet" size={16} />
            <div>
              <b>지급 예정</b>
              <span>정산 계좌 등록 후 안내</span>
            </div>
          </div>
        </div>
      </>
    ),
    ads: (
      <>
        <div className="kpi-list">
          <div className="kpi">
            <Icon name="fb" size={16} />
            <div>
              <b>Meta 계정</b>
              <span>연결이 필요합니다</span>
            </div>
            <span className="badge hold">미연결</span>
          </div>
        </div>
        <div className="note-banner">
          <Icon name="chart" size={15} />
          <span>릴스 광고는 첫 3초 자막이 이탈률을 가장 크게 바꿉니다.</span>
        </div>
      </>
    ),
    meta: (
      <>
        <div className="kpi-list">
          <div className="kpi">
            <Icon name="chart" size={16} />
            <div>
              <b>픽셀</b>
              <span>전환 추적</span>
            </div>
            <span className="badge hold">대기</span>
          </div>
          <div className="kpi">
            <Icon name="instagram" size={16} />
            <div>
              <b>인스타그램</b>
              <span>릴스 교차 게시</span>
            </div>
            <span className="badge wait">설정 필요</span>
          </div>
        </div>
      </>
    ),
    account: (
      <>
        <div className="kpi-list">
          <div className="kpi">
            <Icon name="spark" size={16} />
            <div>
              <b>이번 달 생성</b>
              <span>이미지 0 · 영상 0</span>
            </div>
          </div>
        </div>
        <div className="note-banner">
          <Icon name="wallet" size={15} />
          <span>무료 플랜은 매달 이미지 300장·영상 50편까지 쓸 수 있습니다.</span>
        </div>
      </>
    ),
    studio: null,
  };

  return (
    <aside className="side">
      <div className="side-head">
        <b>{TITLES[tab]}</b>
        <span>요약</span>
      </div>
      {body[tab]}
    </aside>
  );
}
