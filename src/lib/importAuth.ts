import { createHash, timingSafeEqual } from 'crypto';

/** The browser extension (and push.py) authenticate with the IMPORT_SECRET env var. */
export function hasValidImportKey(request: Request) {
  const secret = process.env.IMPORT_SECRET;
  const given = request.headers.get('x-import-key');
  if (!secret || !given) return false;
  const hash = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(hash(secret), hash(given));
}
