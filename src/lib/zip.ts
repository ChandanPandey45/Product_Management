import { deflateRawSync } from 'zlib';

export interface ZipFile {
  name: string; // path inside the zip, with forward slashes
  data: Buffer;
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(data: Buffer) {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1; // fixed, so the same files give the same zip

/** A small .zip writer for a handful of text files. */
export function createZip(files: ZipFile[]): Buffer {
  const parts: Buffer[] = [];
  const directory: Buffer[] = [];
  let offset = 0;

  for (const file of files) {
    const name = Buffer.from(file.name, 'utf8');
    const packed = deflateRawSync(file.data);

    // Shared by the local header and the directory entry: version, flags (UTF-8), method (deflate),
    // time, date, checksum, sizes and name length.
    const info = Buffer.alloc(26);
    info.writeUInt16LE(20, 0);
    info.writeUInt16LE(0x0800, 2);
    info.writeUInt16LE(8, 4);
    info.writeUInt16LE(DOS_DATE, 8);
    info.writeUInt32LE(crc32(file.data), 10);
    info.writeUInt32LE(packed.length, 14);
    info.writeUInt32LE(file.data.length, 18);
    info.writeUInt16LE(name.length, 22);

    const local = Buffer.alloc(4);
    local.writeUInt32LE(0x04034b50, 0);
    parts.push(local, info, name, packed);

    const head = Buffer.alloc(6);
    head.writeUInt32LE(0x02014b50, 0);
    head.writeUInt16LE(20, 4);
    const tail = Buffer.alloc(14); // comment, disk and attributes stay 0
    tail.writeUInt32LE(offset, 10);
    directory.push(head, info, tail, name);

    offset += local.length + info.length + name.length + packed.length;
  }

  const central = Buffer.concat(directory);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(central.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, central, end]);
}
