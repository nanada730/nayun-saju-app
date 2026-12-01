/** Products.tsx — 내 상품 */
import { useState } from 'react';
import { useStore } from '../store';
import { CONCEPTS, categoryLabel } from '../data/concepts';
import { EXPRESSION_TILES } from '../data/styles';
import { Icon } from '../icons';

type Product = {
  id: string;
  conceptId: string;
  price: number;
  onSale: boolean;
  sold: number;
  revenue: number;
};

/** 아직 등록한 상품이 없습니다. 상품을 등록하면 그때부터 판매 수량·매출이 쌓입니다. */
const INITIAL: Product[] = [];

export function Products() {
  const { set, p } = useStore();
  const [items, setItems] = useState(INITIAL);
  const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;
  const total = items.reduce((s, x) => s + x.revenue, 0);

  return (
    <div className="main-inner">
      <div className="page-head">
        <h2>내 상품</h2>
        <p>만든 콘셉트를 상품으로 올리고 판매 현황을 봅니다.</p>
        <span className="spacer" />
        <button className="btn btn-dark" onClick={() => set({ tab: 'studio' })}>
          <Icon name="plus" size={14} />
          새 상품 만들기
        </button>
      </div>

      <div className="stat-row">
        <div className="stat">
          <span>판매 중</span>
          <b>
            {items.filter((i) => i.onSale).length}
            <i>개</i>
          </b>
        </div>
        <div className="stat">
          <span>이번 달 판매</span>
          <b>
            {items.reduce((s, x) => s + x.sold, 0)}
            <i>건</i>
          </b>
        </div>
        <div className="stat">
          <span>누적 매출</span>
          <b style={{ fontSize: 17 }}>{won(total)}</b>
        </div>
      </div>

      <section className="card card-pad">
        <div className="row" style={{ marginBottom: 6 }}>
          <b style={{ fontSize: 13.5 }}>상품 목록</b>
          <span className="muted tiny">{items.length}개</span>
          <span className="spacer" />
          <span className="muted tiny">김나윤 스토어 · 배송 없음(디지털)</span>
        </div>
        <table className="table">
          <thead>
            <tr>
              <th>상품</th>
              <th>가격</th>
              <th>판매</th>
              <th>매출</th>
              <th style={{ width: 78 }}>판매 상태</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ padding: 0, borderBottom: 0 }}>
                  <div className="empty-block" style={{ margin: '10px 0' }}>
                    <p style={{ margin: 0, fontWeight: 600, color: '#6d6a61' }}>아직 등록한 상품이 없어요.</p>
                    <p style={{ margin: '6px 0 0' }}>
                      「AI 상황 스튜디오」에서 콘셉트를 만들고 판매를 시작하면, 상품과 판매 현황이 여기에
                      표시됩니다.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              items.map((it, i) => {
                const c = CONCEPTS.find((x) => x.id === it.conceptId)!;
                return (
                  <tr key={it.id}>
                    <td>
                      <div className="cellflex">
                        <img className="thumb-sm" src={EXPRESSION_TILES[i % 4].img} alt="" />
                        <div>
                          <b>{c.title}</b>
                          <span>
                            {categoryLabel(c.cat)} · {c.title.includes('부부') ? '리포트+릴스' : '릴스 3편'}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td>{won(it.price)}</td>
                    <td>{it.sold}건</td>
                    <td>{won(it.revenue)}</td>
                    <td>
                      <button
                        className="row"
                        style={{ gap: 6 }}
                        onClick={() =>
                          setItems((prev) =>
                            prev.map((x) => (x.id === it.id ? { ...x, onSale: !x.onSale } : x)),
                          )
                        }
                      >
                        <span className={`toggle ${it.onSale ? 'on' : ''}`} />
                        <span className="tiny muted">{it.onSale ? '판매 중' : '중지'}</span>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </section>

      <div className="note-banner">
        <Icon name="spark" size={15} />
        <span>
          지금 고른 콘셉트 「{p.name}」도 상품으로 올릴 수 있습니다. 콘셉트를 고르고 「AI 인물 사진 생성」까지 마치면
          상품 등록이 열립니다.
        </span>
      </div>
    </div>
  );
}
