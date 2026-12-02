/**
 * TextDragLayer.tsx — 9:16 미리보기 위에서 대문글·자막을 마우스/손가락으로 옮기는 층.
 * 좌표는 0~1 비율이라 캔버스가 커지든 작아지든 실제 영상과 같은 자리에 놓입니다.
 */
import { useCallback, useRef, useState } from 'react';
import type { ReelEdit, TextCard } from '../../lib/editor';
import { clampCard } from '../../lib/editor';
import { boxOf } from '../../render/textcard';

export type TextKey = 'hook' | 'sub';

export function TextDragLayer({
  canvasRef,
  hookText,
  subText,
  edit,
  fontsReady,
  selected,
  onSelect,
  onMove,
  onNotice,
}: {
  canvasRef: { current: HTMLCanvasElement | null };
  hookText: string;
  subText: string;
  edit: ReelEdit;
  fontsReady: boolean;
  selected: TextKey | null;
  onSelect: (key: TextKey | null) => void;
  onMove: (key: TextKey, x: number, y: number) => void;
  onNotice?: (message: string) => void;
}) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState<TextKey | null>(null);
  const dragRef = useRef<{ key: TextKey; startX: number; startY: number; originX: number; originY: number; rect: DOMRect } | null>(null);

  const begin = useCallback(
    (key: TextKey, event: React.PointerEvent<HTMLDivElement>) => {
      const surface = frameRef.current;
      if (!surface) return;
      const rect = surface.getBoundingClientRect();
      const card: TextCard = key === 'hook' ? edit.hook : edit.sub;
      dragRef.current = {
        key,
        startX: event.clientX,
        startY: event.clientY,
        originX: card.x,
        originY: card.y,
        rect,
      };
      setDragging(key);
      onSelect(key);
      event.currentTarget.setPointerCapture(event.pointerId);
      event.preventDefault();
    },
    [edit.hook, edit.sub, onSelect],
  );

  const move = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag) return;
      const dx = (event.clientX - drag.startX) / Math.max(1, drag.rect.width);
      const dy = (event.clientY - drag.startY) / Math.max(1, drag.rect.height);
      const next = clampCard({ ...(drag.key === 'hook' ? edit.hook : edit.sub), x: drag.originX + dx, y: drag.originY + dy });
      onMove(drag.key, next.x, next.y);
      event.preventDefault();
    },
    [edit.hook, edit.sub, onMove],
  );

  const end = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current) {
      onNotice?.(`${dragRef.current.key === 'hook' ? '대문글' : '자막'} 위치를 저장했어요. 영상에도 같은 자리로 들어갑니다.`);
    }
    dragRef.current = null;
    setDragging(null);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }, [onNotice]);

  const boxes: { key: TextKey; text: string; card: TextCard; label: string }[] = [
    { key: 'hook', text: hookText, card: edit.hook, label: '대문글' },
    { key: 'sub', text: subText, card: edit.sub, label: '자막' },
  ];

  return (
    <div className="dragLayer" ref={frameRef} aria-hidden={false}>
      {boxes.map(({ key, text, card, label }) => {
        const box = boxOf(text || ' ', card, fontsReady);
        const active = selected === key;
        return (
          <div
            key={key}
            className={`dragBox${active ? ' is-active' : ''}${dragging === key ? ' is-dragging' : ''}`}
            style={{
              left: `${box.x * 100}%`,
              top: `${box.y * 100}%`,
              width: `${Math.max(8, box.w * 100)}%`,
              height: `${Math.max(4, box.h * 100)}%`,
            }}
            onPointerDown={(event) => begin(key, event)}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={end}
            role="button"
            tabIndex={0}
            aria-label={`${label} 위치 옮기기`}
            title="끌어서 옮기기 · 모서리로 크기 조절은 아래 슬라이더"
            onKeyDown={(event) => {
              const step = event.shiftKey ? 0.02 : 0.005;
              if (event.key === 'ArrowLeft') onMove(key, card.x - step, card.y);
              else if (event.key === 'ArrowRight') onMove(key, card.x + step, card.y);
              else if (event.key === 'ArrowUp') onMove(key, card.x, card.y - step);
              else if (event.key === 'ArrowDown') onMove(key, card.x, card.y + step);
              else return;
              event.preventDefault();
            }}
          >
            <span className="dragBox__label">
              {label} <em>✥</em>
            </span>
            {dragging === key ? <span className="dragBox__cross" /> : null}
          </div>
        );
      })}
    </div>
  );
}
