/** Sales.tsx — 주문 관리 · 정산 관리(준비 중) · 페이스북 광고 · 마케팅·Meta 설정 */
import { useState } from 'react';
import { useStore } from '../store';
import { asset } from '../../lib/base';
import { Icon } from '../icons';

const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

/* ── 주문 관리 ─────────────────────────────────────────── */
type Order = {
  id: string;
  product: string;
  buyer: string;
  amount: number;
  state: '결제 완료' | '제작 중' | '전달 완료' | '환불 요청';
  at: string;
  memo?: string;
};

const ORDERS: Order[] = [
  { id: 'ORD-241201-0183', product: '썸에서 연인으로 보살', buyer: 'leedo**', amount: 12900, state: '제작 중', at: '12-01 18:22', memo: '영상 3편 중 1편 완료 · 자막 검수 중' },
  { id: 'ORD-241201-0182', product: '소개팅 인연풀이 도사', buyer: 'sujin**', amount: 14900, state: '결제 완료', at: '12-01 17:41', memo: '인물 생성 대기' },
  { id: 'ORD-241201-0181', product: '부부 돈 대화 보살', buyer: 'minjae**', amount: 19900, state: '전달 완료', at: '12-01 15:08', memo: '리포트·릴스 전달 완료' },
  { id: 'ORD-241130-0176', product: '이직 타이밍 도령', buyer: 'hyeon**', amount: 12900, state: '환불 요청', at: '11-30 21:12', memo: '「사연과 다른 내용」 환불 요청 접수' },
  { id: 'ORD-241130-0175', product: '썸에서 연인으로 보살', buyer: 'yerin**', amount: 12900, state: '전달 완료', at: '11-30 19:55' },
];

export function Orders() {
  const [filter, setFilter] = useState<'전체' | Order['state']>('전체');
  const [sel, setSel] = useState<string | null>(ORDERS[0].id);
  const list = ORDERS.filter((o) => filter === '전체' || o.state === filter);
  const order = ORDERS.find((o) => o.id === sel);
  const badge = (s: Order['state']) =>
    s === '전달 완료' ? 'ok' : s === '제작 중' ? 'wait' : s === '환불 요청' ? 'new' : 'hold';

  return (
    <div className="main-inner">
      <div className="page-head">
        <h2>주문 관리</h2>
        <p>결제·제작·전달 상태를 한 줄로 확인합니다.</p>
      </div>

      <div className="stat-row">
        <div className="stat">
          <span>오늘 주문</span>
          <b>3<i>건</i></b>
        </div>
        <div className="stat">
          <span>제작 중</span>
          <b>1<i>건</i></b>
        </div>
        <div className="stat">
          <span>환불 요청</span>
          <b>1<i>건</i></b>
        </div>
      </div>

      <section className="card card-pad">
        <div className="filters" style={{ marginBottom: 10 }}>
          {(['전체', '결제 완료', '제작 중', '전달 완료', '환불 요청'] as const).map((f) => (
            <button key={f} className={`chip ${filter === f ? 'on' : ''}`} onClick={() => setFilter(f)}>
              {f}
            </button>
          ))}
          <span className="spacer" />
          <span className="muted tiny">{list.length}건</span>
        </div>
        <table className="table">
          <thead>
            <tr>
              <th>주문번호</th>
              <th>상품</th>
              <th>구매자</th>
              <th>금액</th>
              <th>상태</th>
              <th>주문일</th>
            </tr>
          </thead>
          <tbody>
            {list.map((o) => (
              <tr key={o.id} onClick={() => setSel(o.id)} style={{ cursor: 'pointer' }}>
                <td style={{ fontVariantNumeric: 'tabular-nums' }}>{o.id}</td>
                <td>{o.product}</td>
                <td>{o.buyer}</td>
                <td>{won(o.amount)}</td>
                <td>
                  <span className={`badge ${badge(o.state)}`}>{o.state}</span>
                </td>
                <td className="muted">{o.at}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {order && (
        <section className="card card-pad">
          <div className="row">
            <b style={{ fontSize: 13.5 }}>{order.id}</b>
            <span className={`badge ${badge(order.state)}`}>{order.state}</span>
            <span className="spacer" />
            <button className="btn">영수증</button>
            <button className="btn btn-dark">전달 메시지 보내기</button>
          </div>
          <div className="side-meta" style={{ marginTop: 12, paddingTop: 12 }}>
            <div className="kv">
              상품<b>{order.product}</b>
            </div>
            <div className="kv">
              구매자<b>{order.buyer}</b>
            </div>
            <div className="kv">
              결제 금액<b>{won(order.amount)}</b>
            </div>
            <div className="kv">
              메모<b>{order.memo ?? '—'}</b>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

/* ── 정산 관리 ─────────────────────────────────────────── */
export function Settlement() {
  const rows = [
    { d: '12-01', item: '카드·간편결제 17건', amount: 231400, fee: -23140, net: 208260 },
    { d: '11-30', item: '카드·간편결제 12건', amount: 164800, fee: -16480, net: 148320 },
    { d: '11-29', item: '카드·간편결제 9건', amount: 118900, fee: -11890, net: 107010 },
  ];
  return (
    <div className="main-inner">
      <div className="page-head">
        <h2>정산 관리</h2>
        <p>판매 대금과 지급 일정을 확인합니다.</p>
        <span className="spacer" />
        <span className="badge hold">준비 중</span>
      </div>

      <div className="note-banner">
        <Icon name="clock" size={15} />
        <span>
          정산 관리는 <b>준비 중</b>입니다. 지금까지의 판매 기록은 그대로 쌓이고 있으며, 열리면 최근 3개월 정산이
          자동으로 채워집니다. 정산 주기는 매주 화요일, 지급은 영업일 3일 이내로 예정되어 있습니다.
        </span>
      </div>

      <div className="stat-row">
        <div className="stat">
          <span>이번 달 예상 정산</span>
          <b style={{ filter: 'blur(5px)' }}>{won(1284000)}</b>
        </div>
        <div className="stat">
          <span>지급 예정일</span>
          <b style={{ fontSize: 16 }}>12월 16일 (화)</b>
        </div>
        <div className="stat">
          <span>수수료율</span>
          <b>10<i>%</i></b>
        </div>
      </div>

      <section className="card card-pad" style={{ position: 'relative' }}>
        <div className="row" style={{ marginBottom: 8 }}>
          <b style={{ fontSize: 13.5 }}>최근 정산 내역</b>
          <span className="spacer" />
          <span className="muted tiny">미리보기 · 지급 전</span>
        </div>
        <table className="table">
          <thead>
            <tr>
              <th>일자</th>
              <th>판매</th>
              <th>결제 금액</th>
              <th>수수료</th>
              <th>정산 예정</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.d}>
                <td>{r.d}</td>
                <td>{r.item}</td>
                <td>{won(r.amount)}</td>
                <td className="muted">{won(r.fee)}</td>
                <td>
                  <b>{won(r.net)}</b>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{ textAlign: 'center', marginTop: 14 }}>
          <button className="btn" disabled>
            정산 계좌 등록 (오픈 준비 중)
          </button>
        </div>
      </section>
    </div>
  );
}

/* ── 페이스북 광고 ─────────────────────────────────────── */
export function Ads() {
  const { p, set, palette } = useStore();
  const [budget, setBudget] = useState(30000);
  const [days, setDays] = useState(7);
  const [note, setNote] = useState('');
  const reach = Math.round((budget / 1000) * 118);
  const clicks = Math.round(reach * 0.032);

  return (
    <div className="main-inner">
      <div className="page-head">
        <h2>페이스북 광고</h2>
        <p>만든 릴스를 광고 소재로 바로 올립니다.</p>
      </div>

      <div className="note-banner">
        <Icon name="fb" size={15} />
        <span>
          Meta 광고 계정이 아직 연결되지 않았습니다. <b>마케팅·Meta 설정</b>에서 연결하면 광고를 만들 수 있습니다.
        </span>
      </div>

      <div className="two-col">
        <section className="card card-pad">
          <b style={{ fontSize: 13.5 }}>광고 소재</b>
          <div className="line-item" style={{ marginTop: 6 }}>
            <img className="thumb-sm" src={asset("app/people/gen-front.jpg")} alt="" style={{ width: 44, height: 56 }} />
            <div className="grow">
              <b>{p.name}</b>
              <span>
                세로 9:16 · 자막 {p.subtitleOn ? '포함' : '없음'} · 목소리 {p.rate.toFixed(1)}배
              </span>
            </div>
            <span className="badge ok">준비됨</span>
          </div>
          <div className="row" style={{ marginTop: 10 }}>
            <span className="chip ghost" style={{ background: palette.frame }}>
              <span
                style={{ width: 12, height: 12, borderRadius: 3, background: palette.hex, display: 'inline-block' }}
              />
              {palette.name}
            </span>
            <span className="chip ghost">{p.age}</span>
            <span className="chip ghost">릴스 1편</span>
          </div>

          <div className="row2fields" style={{ marginTop: 14 }}>
            <div className="field">
              <span className="label">일 예산</span>
              <input
                className="input"
                type="number"
                value={budget}
                step={5000}
                min={5000}
                onChange={(e) => setBudget(Number(e.target.value))}
              />
            </div>
            <div className="field">
              <span className="label">기간</span>
              <select className="input" value={days} onChange={(e) => setDays(Number(e.target.value))}>
                <option value={3}>3일</option>
                <option value={7}>7일</option>
                <option value={14}>14일</option>
                <option value={30}>30일</option>
              </select>
            </div>
          </div>
        </section>

        <section className="card card-pad">
          <b style={{ fontSize: 13.5 }}>예상 결과</b>
          <div className="kpi-list" style={{ marginTop: 8 }}>
            <div className="kpi">
              <Icon name="users" size={16} />
              <div>
                <b>도달</b>
                <span>하루 기준</span>
              </div>
              <span className="num">{reach.toLocaleString('ko-KR')}</span>
            </div>
            <div className="kpi">
              <Icon name="chart" size={16} />
              <div>
                <b>링크 클릭</b>
                <span>CTR 3.2% 가정</span>
              </div>
              <span className="num">{clicks}</span>
            </div>
            <div className="kpi">
              <Icon name="wallet" size={16} />
              <div>
                <b>총 지출</b>
                <span>
                  {days}일 × {won(budget)}
                </span>
              </div>
              <span className="num">{won(budget * days)}</span>
            </div>
          </div>
          <button
            className="btn btn-dark btn-block btn-lg"
            style={{ marginTop: 12 }}
            onClick={() => {
              setNote('Meta 광고 계정을 먼저 연결해 주세요.');
              set({ tab: 'meta' });
            }}
          >
            광고 만들기
          </button>
          {note && <p className="help" style={{ marginTop: 8 }}>{note}</p>}
        </section>
      </div>
    </div>
  );
}

/* ── 마케팅·Meta 설정 ──────────────────────────────────── */
export function MetaSetup() {
  const [pixel, setPixel] = useState('');
  const [page, setPage] = useState('사주의점');
  const [event, setEvent] = useState('구매 완료');
  const [auto, setAuto] = useState(true);
  const [saved, setSaved] = useState(false);

  return (
    <div className="main-inner">
      <div className="page-head">
        <h2>마케팅·Meta 설정</h2>
        <p>광고 계정과 전환 추적을 연결합니다.</p>
      </div>

      <div className="two-col">
        <section className="card card-pad">
          <div className="field">
            <span className="label">Meta 광고 계정</span>
            <div className="row">
              <span className="badge hold">연결 안 됨</span>
              <span className="help">계정을 연결하면 광고 만들기와 성과 수집이 열립니다.</span>
            </div>
            <button className="btn btn-sage" style={{ alignSelf: 'flex-start', marginTop: 4 }}>
              <Icon name="fb" size={14} />
              Meta 계정 연결
            </button>
          </div>

          <div className="row2fields">
            <div className="field">
              <span className="label">Meta 픽셀 ID</span>
              <input
                className="input"
                placeholder="예) 123456789012345"
                value={pixel}
                onChange={(e) => setPixel(e.target.value)}
              />
            </div>
            <div className="field">
              <span className="label">연결할 페이지</span>
              <select className="input" value={page} onChange={(e) => setPage(e.target.value)}>
                <option>사주의점</option>
                <option>사주의점 스튜디오</option>
                <option>새 페이지 만들기</option>
              </select>
            </div>
          </div>

          <div className="field">
            <span className="label">전환으로 볼 이벤트</span>
            <select className="input" value={event} onChange={(e) => setEvent(e.target.value)}>
              <option>구매 완료</option>
              <option>장바구니 담기</option>
              <option>상품 보기</option>
              <option>문의 보내기</option>
            </select>
          </div>

          <div className="field">
            <span className="label">자동 마케팅</span>
            <div className="row">
              <button className={`toggle ${auto ? 'on' : ''}`} onClick={() => setAuto((v) => !v)} />
              <span className="help">새 릴스가 완성되면 광고 소재 후보로 자동 등록합니다.</span>
            </div>
          </div>

          <div className="row" style={{ marginTop: 6 }}>
            <button
              className="btn btn-dark"
              onClick={() => {
                setSaved(true);
                window.setTimeout(() => setSaved(false), 1800);
              }}
            >
              설정 저장
            </button>
            {saved && <span className="help ok"><Icon name="check" size={13} /> 저장했습니다</span>}
          </div>
        </section>

        <section className="card card-pad">
          <b style={{ fontSize: 13.5 }}>연결 상태</b>
          <div className="kpi-list" style={{ marginTop: 8 }}>
            <div className="kpi">
              <Icon name="fb" size={16} />
              <div>
                <b>광고 계정</b>
                <span>Meta Business</span>
              </div>
              <span className="badge hold">미연결</span>
            </div>
            <div className="kpi">
              <Icon name="chart" size={16} />
              <div>
                <b>픽셀</b>
                <span>{pixel ? pixel : '등록된 픽셀 없음'}</span>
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
          <div className="note-banner" style={{ marginTop: 10 }}>
            <Icon name="doc" size={15} />
            <span>연결에는 Meta 비즈니스 계정 관리자 권한이 필요합니다. 권한이 없다면 초대를 요청해 주세요.</span>
          </div>
        </section>
      </div>
    </div>
  );
}
