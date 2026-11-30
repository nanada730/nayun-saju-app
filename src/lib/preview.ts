/**
 * 기획자 미리보기(체험 토글) 상태 — 이 기기에만 저장합니다.
 * 실제 결제 없이 프리미엄 리포트 내용을 검수하기 위한 스위치입니다.
 */
const KEY = 'nayun-saju.preview.v1';

export function loadPreview(): boolean {
  try {
    return localStorage.getItem(KEY) === 'on';
  } catch {
    return false;
  }
}

export function savePreview(on: boolean): void {
  try {
    if (on) localStorage.setItem(KEY, 'on');
    else localStorage.removeItem(KEY);
  } catch {
    /* 저장이 막혀도 이번 화면에서는 동작합니다 */
  }
}
