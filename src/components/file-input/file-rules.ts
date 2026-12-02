export type RejectReason = 'type' | 'size' | 'count' | 'folder';

const UNITS = ['B', 'KB', 'MB', 'GB'];
const STEP = 1024;

/** バイト数を読みやすくする（1.5 MB など）。 */
export function formatBytes(bytes: number): string {
  let value = bytes;
  let unit = 0;
  while (value >= STEP && unit < UNITS.length - 1) {
    value /= STEP;
    unit++;
  }
  const digits = unit === 0 || value >= 10 ? 0 : 1;
  return `${value.toFixed(digits)} ${UNITS[unit]}`;
}

/** <input accept> と同じ書き方（'.pdf,image/*,application/json'）に合うか。 */
export function acceptsFile(accept: string | undefined, file: { name: string; type: string }): boolean {
  if (!accept?.trim()) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return accept
    .split(',')
    .map(rule => rule.trim().toLowerCase())
    .filter(Boolean)
    .some(rule => (rule.startsWith('.') ? name.endsWith(rule) : rule.endsWith('/*') ? type.startsWith(rule.slice(0, -1)) : type === rule));
}

/** 追加しようとしたファイルを、受け付けるものと理由つきで断るものに分ける。 */
export function screenFiles(
  files: readonly File[],
  rules: { accept?: string; maxSize?: number; maxFiles?: number; existing: number },
): { accepted: File[]; rejected: { file: File; reason: RejectReason }[] } {
  const accepted: File[] = [];
  const rejected: { file: File; reason: RejectReason }[] = [];
  for (const file of files) {
    if (!acceptsFile(rules.accept, file)) rejected.push({ file, reason: 'type' });
    else if (rules.maxSize !== undefined && file.size > rules.maxSize) rejected.push({ file, reason: 'size' });
    else if (rules.maxFiles !== undefined && rules.existing + accepted.length >= rules.maxFiles) rejected.push({ file, reason: 'count' });
    else accepted.push(file);
  }
  return { accepted, rejected };
}
