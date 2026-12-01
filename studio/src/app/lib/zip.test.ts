import { describe, expect, it } from 'vitest';
import { buildZip } from './zip';

const enc = new TextEncoder();

describe('ZIP 만들기', () => {
  it('파일 개수와 이름이 그대로 담긴다', () => {
    const zip = buildZip(
      [
        { name: 'a.txt', data: enc.encode('hello') },
        { name: '폴더/b.txt', data: enc.encode('안녕하세요') },
      ],
      new Date('2026-12-01T10:00:00'),
    );
    // 로컬 헤더 시그니처
    expect(zip[0]).toBe(0x50);
    expect(zip[1]).toBe(0x4b);
    expect(zip[2]).toBe(0x03);
    expect(zip[3]).toBe(0x04);

    const view = new DataView(zip.buffer);
    // EOCD는 마지막 22바이트
    const eocd = zip.length - 22;
    expect(view.getUint32(eocd, true)).toBe(0x06054b50);
    expect(view.getUint16(eocd + 8, true)).toBe(2);
    expect(view.getUint16(eocd + 10, true)).toBe(2);

    const text = new TextDecoder().decode(zip);
    expect(text).toContain('a.txt');
    expect(text).toContain('폴더/b.txt');
  });

  it('빈 목록도 유효한 ZIP(22바이트)이 된다', () => {
    const zip = buildZip([], new Date('2026-12-01T10:00:00'));
    expect(zip.length).toBe(22);
    expect(new DataView(zip.buffer).getUint32(0, true)).toBe(0x06054b50);
  });

  it('데이터 길이가 헤더에 정확히 적힌다', () => {
    const data = enc.encode('가나다라마바사');
    const zip = buildZip([{ name: 'x.bin', data }]);
    const view = new DataView(zip.buffer);
    expect(view.getUint32(18, true)).toBe(data.length); // 압축 크기
    expect(view.getUint32(22, true)).toBe(data.length); // 원본 크기
    expect(view.getUint16(26, true)).toBe(5); // 파일명 길이
  });
});
