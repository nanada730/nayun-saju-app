import { copyText } from '../lib/ui';
import { bannedIn, charCount, len } from '../lib/text-rules';
import type { ContentPack } from '../lib/types';

interface Props {
  pack: ContentPack;
  onChange: (field: 'thread' | 'instagram' | 'blog', value: string) => void;
  onToast: (msg: string) => void;
}

const BLOCKS: Array<{ key: 'thread' | 'instagram' | 'blog'; title: string; hint: string; limit?: [number, number] }> = [
  { key: 'thread', title: '🧵 스레드', hint: '첫 줄 훅 + 본문 + 댓글 유도 질문 + 링크', limit: [300, 480] },
  { key: 'instagram', title: '📸 인스타 캡션', hint: '카드 문구를 이어 붙인 캡션 + 해시태그' },
  { key: 'blog', title: '📝 네이버 블로그 초안', hint: '짧은 줄바꿈 · ~했답니다 말투 (복사해서 다듬어 쓰세요)' },
];

export default function TextStage({ pack, onChange, onToast }: Props) {
  const copy = async (key: keyof ContentPack) => {
    const value = pack[key];
    if (typeof value !== 'string') return;
    const ok = await copyText(value);
    onToast(ok ? '복사했어요' : '복사가 막혔어요. 길게 눌러 복사해 주세요.');
  };

  return (
    <div className="texts">
      {BLOCKS.map((b) => {
        const value = pack[b.key];
        const banned = bannedIn(value);
        const count = charCount(value);
        const over = b.limit ? count > b.limit[1] : false;
        return (
          <section key={b.key} className="texts__block">
            <header>
              <div>
                <h3>{b.title}</h3>
                <p>{b.hint}</p>
              </div>
              <button type="button" className="btn btn--sm" onClick={() => copy(b.key)}>복사</button>
            </header>
            <textarea
              value={value}
              onChange={(e) => onChange(b.key, e.target.value)}
              spellCheck={false}
              rows={b.key === 'blog' ? 16 : b.key === 'instagram' ? 12 : 10}
              aria-label={b.title}
            />
            <div className="texts__meta">
              <span>{count.toLocaleString()}자 (공백 제외) · {len(value)}자</span>
              {b.limit && <span className={over ? 'warn' : 'ok'}>{b.limit[0]}~{b.limit[1]}자 권장</span>}
              <span className={banned.length ? 'warn' : 'ok'}>
                {banned.length ? `금지어: ${banned.join(', ')}` : '금지어 0건'}
              </span>
            </div>
          </section>
        );
      })}
      <p className="note">
        모든 글은 <code>nayun-saju.nanada730.workers.dev</code>로 이어지고, 입력값은 기기에만 저장된다는 안내가 들어 있어요.
        블로그는 초안까지만 만들고, 사진과 발행은 직접 하시면 돼요.
      </p>
    </div>
  );
}
