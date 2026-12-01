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

const INITIAL: Product[] = [
  { id: 'pr-01', conceptId: 'love-01', price: 12900, onSale: true, sold: 64, revenue: 825600 },
  { id: 'pr-02', conceptId: 'love-02', price: 14900, onSale: true, sold: 41, revenue: 610900 },
  { id: 'pr-03', conceptId: 'marriage-04', price: 19900, onSale: true, sold: 23, revenue: 457700 },
  { id: 'pr-04', conceptId: 'work-01', price: 12900, onSale: false, sold: 0, revenue: 0 },
];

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
            {items.map((it, i) => {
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
            })}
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
