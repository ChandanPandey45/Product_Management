import { readdir, readFile } from 'fs/promises';
import path from 'path';
import { createZip, type ZipFile } from '@/lib/zip';

// Made when the app is built, from the extension folder as it is at that moment.
export const dynamic = 'force-static';

// Anyone can download this, so only the extension's own kinds of file go in (never .env and the like).
const INCLUDED = /^[^.].*\.(js|json|html|css|png|svg)$/;

async function collect(folder: string, prefix = ''): Promise<ZipFile[]> {
  const entries = await readdir(folder, { withFileTypes: true });
  entries.sort((a, b) => a.name.localeCompare(b.name));
  const files: ZipFile[] = [];
  for (const entry of entries) {
    const full = path.join(folder, entry.name);
    if (entry.isDirectory() && !entry.name.startsWith('.')) {
      files.push(...(await collect(full, `${prefix}${entry.name}/`)));
    } else if (entry.isFile() && INCLUDED.test(entry.name)) {
      files.push({ name: prefix + entry.name, data: await readFile(full) });
    }
  }
  return files;
}

/** The Tranzita Sync browser extension as a zip, with manifest.json at its top level. */
export async function GET() {
  const files = await collect(path.join(process.cwd(), 'extension'));
  if (!files.some(f => f.name === 'manifest.json')) throw new Error('The extension folder is incomplete.');
  return new Response(new Uint8Array(createZip(files)), {
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': 'attachment; filename="tranzita-sync.zip"',
    },
  });
}
