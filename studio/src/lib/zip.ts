/**
 * zip.ts — 의존성 없는 ZIP 묶음 (무압축 store 방식).
 * 카드뉴스 5장(1080×1350 PNG)과 텍스트 파일을 브라우저에서 바로 묶어 내려받습니다.
 * ZIP 규격: 로컬 헤더 + 데이터 + 중앙 디렉터리 + 끝 레코드. CRC32는 표준 다항식.
 */

export interface ZipEntry {
  name: string;
  data: Uint8Array;
  /** 수정 시각 (기본: 지금) */
  date?: Date;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i += 1) {
    crc = CRC_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function dosTime(date: Date): { time: number; date: number } {
  const year = Math.max(1980, date.getFullYear());
  return {
    time: (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2),
    date: ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate(),
  };
}

function u16(view: DataView, offset: number, value: number): void {
  view.setUint16(offset, value & 0xffff, true);
}

function u32(view: DataView, offset: number, value: number): void {
  view.setUint32(offset, value >>> 0, true);
}

const encoder = new TextEncoder();

export function zipName(name: string): Uint8Array {
  return encoder.encode(name);
}

/** 엔트리들을 하나의 ZIP Blob으로 묶습니다. */
export function createZip(entries: ZipEntry[]): Blob {
  const prepared = entries.map((entry) => {
    const nameBytes = zipName(entry.name);
    const date = entry.date ?? new Date();
    const stamp = dosTime(date);
    const crc = crc32(entry.data);
    return { ...entry, nameBytes, stamp, crc };
  });

  let localSize = 0;
  for (const p of prepared) localSize += 30 + p.nameBytes.length + p.data.length;
  const centralSize = prepared.reduce((sum, p) => sum + 46 + p.nameBytes.length, 0);
  const endSize = 22;
  const buffer = new ArrayBuffer(localSize + centralSize + endSize);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  let offset = 0;
  const offsets: number[] = [];

  for (const p of prepared) {
    offsets.push(offset);
    u32(view, offset, 0x04034b50); // local file header
    u16(view, offset + 4, 20); // version needed
    u16(view, offset + 6, 0x0800); // UTF-8 flag
    u16(view, offset + 8, 0); // store
    u16(view, offset + 10, p.stamp.time);
    u16(view, offset + 12, p.stamp.date);
    u32(view, offset + 14, p.crc);
    u32(view, offset + 18, p.data.length);
    u32(view, offset + 22, p.data.length);
    u16(view, offset + 26, p.nameBytes.length);
    u16(view, offset + 28, 0);
    bytes.set(p.nameBytes, offset + 30);
    bytes.set(p.data, offset + 30 + p.nameBytes.length);
    offset += 30 + p.nameBytes.length + p.data.length;
  }

  const centralStart = offset;
  prepared.forEach((p, index) => {
    u32(view, offset, 0x02014b50); // central directory header
    u16(view, offset + 4, 20); // version made by
    u16(view, offset + 6, 20); // version needed
    u16(view, offset + 8, 0x0800);
    u16(view, offset + 10, 0);
    u16(view, offset + 12, p.stamp.time);
    u16(view, offset + 14, p.stamp.date);
    u32(view, offset + 16, p.crc);
    u32(view, offset + 20, p.data.length);
    u32(view, offset + 24, p.data.length);
    u16(view, offset + 28, p.nameBytes.length);
    u16(view, offset + 30, 0);
    u16(view, offset + 32, 0);
    u16(view, offset + 34, 0);
    u16(view, offset + 36, 0);
    u32(view, offset + 38, 0);
    u32(view, offset + 42, offsets[index]);
    bytes.set(p.nameBytes, offset + 46);
    offset += 46 + p.nameBytes.length;
  });

  u32(view, offset, 0x06054b50);
  u16(view, offset + 4, 0);
  u16(view, offset + 6, 0);
  u16(view, offset + 8, prepared.length);
  u16(view, offset + 10, prepared.length);
  u32(view, offset + 12, offset - centralStart);
  u32(view, offset + 16, centralStart);
  u16(view, offset + 20, 0);

  return new Blob([buffer], { type: 'application/zip' });
}

/** PNG Blob → Uint8Array */
export async function blobBytes(blob: Blob): Promise<Uint8Array> {
  return new Uint8Array(await blob.arrayBuffer());
}

/** 문자열 → ZIP 엔트리 */
export function textEntry(name: string, text: string): ZipEntry {
  return { name, data: encoder.encode(text) };
}

/** Blob → ZIP 엔트리 */
export async function blobEntry(name: string, blob: Blob): Promise<ZipEntry> {
  return { name, data: await blobBytes(blob) };
}
