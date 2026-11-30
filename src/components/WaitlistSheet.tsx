import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { IconCheck, IconSparkle } from './Icons';
import {
  WAITLIST_PRODUCT_LABEL,
  hasWaitlist,
  loadWaitlist,
  saveWaitlistEntry,
  type WaitlistProduct,
} from '../lib/waitlist';
import { INSTAGRAM_URL, INSTAGRAM_HANDLE } from '../lib/brand';

interface Props {
  /** 미리 고른 상품 — 없으면 '전체' */
  product?: WaitlistProduct;
  onClose: () => void;
}

const ORDER: WaitlistProduct[] = ['all', 'newyear', 'wealth', 'love', 'allinone'];

/**
 * 출시 전 결제 버튼이 연결되는 대기자 신청 시트.
 * 실제 결제·청구는 없고, 신청은 이 기기 localStorage에만 남습니다.
 */
export function WaitlistSheet({ product = 'all', onClose }: Props) {
  const [picked, setPicked] = useState<WaitlistProduct>(product);
  const [nickname, setNickname] = useState('');
  const [done, setDone] = useState(() => hasWaitlist(product));
  const [count, setCount] = useState(() => loadWaitlist().length);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  function submit() {
    const next = saveWaitlistEntry({ product: picked, nickname: nickname.trim().slice(0, 20), at: Date.now() });
    setCount(next.length);
    setDone(true);
  }

  return createPortal(
    <div className="sheet-overlay" role="presentation" onClick={onClose}>
      <div
        className="sheet-panel waitlist-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="출시 알림 받기"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet-head">
          <div>
            <span className="eyebrow">출시 알림 · 오픈 특가</span>
            <h2>가장 먼저 알려 드릴게요</h2>
          </div>
          <button type="button" className="btn sheet-close" onClick={onClose} aria-label="닫기">
            닫기
          </button>
        </div>

        <div className="sheet-body">
          {!done ? (
            <>
              <p className="body-text">
                지금은 <b>정식 출시 전</b>이라 결제가 열리지 않아요. 아래에서 원하는 리포트를 골라 두시면, 출시와
                오픈 특가 소식을 <b>{INSTAGRAM_HANDLE}</b>에서 가장 먼저 전해 드려요.
              </p>

              <div className="waitlist-product" role="group" aria-label="알림 받을 리포트">
                {ORDER.map((id) => (
                  <button
                    key={id}
                    type="button"
                    className={`waitlist-chip${picked === id ? ' on' : ''}`}
                    aria-pressed={picked === id}
                    onClick={() => setPicked(id)}
                  >
                    {WAITLIST_PRODUCT_LABEL[id]}
                    {hasWaitlist(id) && <span className="waitlist-done-dot" aria-label="신청함" />}
                  </button>
                ))}
              </div>

              <label className="field" style={{ marginTop: 14 }}>
                <span className="field-label">부를 이름 (선택)</span>
                <input
                  className="input"
                  value={nickname}
                  maxLength={20}
                  placeholder="예: 나윤"
                  onChange={(e) => setNickname(e.target.value)}
                  inputMode="text"
                  autoComplete="off"
                />
                <span className="field-help">이름을 비워 두어도 신청할 수 있어요.</span>
              </label>

              <button type="button" className="btn btn-primary btn-block" style={{ marginTop: 16 }} onClick={submit}>
                <IconSparkle width={16} height={16} /> 출시 알림 신청하기
              </button>

              <div className="waitlist-fine">
                <b>이렇게 저장돼요</b>
                <ul>
                  <li>신청 내용은 <b>이 기기 안에만</b> 저장돼요. 서버로 보내지 않아요.</li>
                  <li>전화번호·이메일은 받지 않아요. 실제 알림 발송은 정식 출시 후에 열려요.</li>
                  <li>출시·오픈 특가 소식은 인스타 <b>{INSTAGRAM_HANDLE}</b>에서 가장 먼저 알려 드려요.</li>
                </ul>
              </div>
            </>
          ) : (
            <div className="waitlist-done">
              <span className="waitlist-check" aria-hidden="true">
                <IconCheck width={26} height={26} />
              </span>
              <h3>신청을 이 기기에 저장했어요</h3>
              <p>
                <b>{WAITLIST_PRODUCT_LABEL[picked]}</b>
                {nickname.trim() ? ` · ${nickname.trim()}님` : ''}
                <br />
                정식 출시와 오픈 특가 소식은 <b>{INSTAGRAM_HANDLE}</b>에서 가장 먼저 전해 드려요.
              </p>
              <a className="btn btn-primary btn-block" href={INSTAGRAM_URL} target="_blank" rel="noreferrer">
                인스타에서 소식 받기
              </a>
              <button type="button" className="btn btn-ghost btn-block" onClick={() => setDone(false)}>
                다른 리포트도 신청하기
              </button>
              <p className="tiny">
                지금까지 이 기기에서 신청한 리포트 {count}건 · 결제는 이뤄지지 않았어요.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
