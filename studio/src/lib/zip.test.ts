import { describe, expect, it } from 'vitest';
import { crc32, createZip, textEntry } from './zip';

function bytesOf(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

describe('ZIP 묶음', () => {
  it('CRC32 표준 검증값과 일치한다', () => {
    expect(crc32(bytesOf('123456789'))).toBe(0xcbf43926);
    expect(crc32(new Uint8Array())).toBe(0);
  });

  it('엔트리를 넣은 만큼 중앙 디렉터리 레코드가 생긴다', async () => {
    const blob = createZip([
      textEntry('a.txt', '안녕하세요'),
      textEntry('b.txt', '해무리 스튜디오'),
    ]);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const view = new DataView(bytes.buffer);
    // 로컬 헤더 시그니처
    expect(view.getUint32(0, true)).toBe(0x04034b50);
    // 끝 레코드의 엔트리 수 = 2
    expect(view.getUint16(bytes.length - 22 + 8, true)).toBe(2);
    // 파일 이름이 UTF-8로 들어 있다
    const text = new TextDecoder().decode(bytes);
    expect(text).toContain('a.txt');
    expect(text).toContain('b.txt');
  });
});
