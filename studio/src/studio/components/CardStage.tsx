import { useEffect, useRef, useState } from 'react';
import { canvasToPng, downloadBlob } from '../lib/ui';
import { drawCardFrame } from '../render/draw';
import type { ContentPack } from '../lib/types';

interface Props {
  pack: ContentPack;
  onToast: (msg: string) => void;
}

function CardCanvas({ pack, index, className }: { pack: ContentPack; index: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    c.width = 1080;
    c.height = 1350;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    drawCardFrame(ctx, pack, index);
  }, [pack, index]);
  return <canvas ref={ref} className={className} aria-label={`카드뉴스 ${index + 1}장`} />;
}

export default function CardStage({ pack, onToast }: Props) {
  const [active, setActive] = useState(0);

  const saveOne = async (index: number) => {
    const c = document.createElement('canvas');
    c.width = 1080;
    c.height = 1350;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    drawCardFrame(ctx, pack, index);
    const blob = await canvasToPng(c);
    if (blob) {
      downloadBlob(blob, `haemuri-card-${pack.id}-${String(index + 1).padStart(2, '0')}.png`);
      onToast(`${index + 1}장 PNG를 저장했어요`);
    }
  };

  const saveAll = async () => {
    for (let i = 0; i < pack.slides.length; i++) {
      await saveOne(i);
      await new Promise((r) => setTimeout(r, 420));
    }
    onToast('카드뉴스 5장을 모두 저장했어요');
  };

  return (
    <div className="cards">
      <div className="cards__main">
        <CardCanvas pack={pack} index={active} className="cards__big" />
        <div className="cards__bar">
          <span className="cards__count">{active + 1} / {pack.slides.length} · 1080×1350 (4:5)</span>
          <div className="cards__barBtns">
            <button type="button" className="btn btn--sm" onClick={() => saveOne(active)}>이 장 PNG</button>
            <button type="button" className="btn btn--primary btn--sm" onClick={saveAll}>5장 모두 저장</button>
          </div>
        </div>
      </div>
      <div className="cards__thumbs">
        {pack.slides.map((s, i) => (
          <button
            key={i}
            type="button"
            className={`cards__thumb ${i === active ? 'on' : ''}`}
            onClick={() => setActive(i)}
            aria-label={`${i + 1}장 ${s.label}`}
          >
            <CardCanvas pack={pack} index={i} className="cards__thumbCanvas" />
            <span>{s.label}</span>
          </button>
        ))}
      </div>
      <p className="note">
        표지 → 본문 3장 → CTA 5장이에요. 문구는 아래 편집기에서 고치면 카드·영상 미리보기에 바로 반영돼요.
        인스타에는 1장씩 순서대로 올리면 돼요.
      </p>
    </div>
  );
}
