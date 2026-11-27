import fs from 'fs';

/**
 * Orders can arrive from the local Python sync (database, then CSV) or from the browser
 * extension (database only). Use the database when there is no CSV, or when it is newer.
 */
export function preferDatabase(csvPath: string, newestDbRow: Date | null | undefined) {
  if (!fs.existsSync(csvPath)) return true;
  return !!newestDbRow && newestDbRow.getTime() > fs.statSync(csvPath).mtimeMs + 60_000;
}
