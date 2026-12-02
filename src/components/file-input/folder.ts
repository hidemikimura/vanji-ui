/** webkitGetAsEntry が返す、ファイルとフォルダーの最小限の型。 */
interface EntryBase {
  name: string;
  fullPath: string;
  isFile: boolean;
  isDirectory: boolean;
}
export interface FileEntryLike extends EntryBase {
  file(success: (file: File) => void, error?: (err: unknown) => void): void;
}
export interface DirectoryEntryLike extends EntryBase {
  createReader(): { readEntries(success: (entries: EntryLike[]) => void, error?: (err: unknown) => void): void };
}
export type EntryLike = FileEntryLike | DirectoryEntryLike;

export const entryOf = (item: DataTransferItem): EntryLike | null =>
  (item as { webkitGetAsEntry?: () => EntryLike | null }).webkitGetAsEntry?.() ?? null;

/** 隠しファイル・フォルダー（.DS_Store・.git など）。 */
const isHidden = (name: string) => name.startsWith('.');

const readBatch = (reader: ReturnType<DirectoryEntryLike['createReader']>) =>
  new Promise<EntryLike[]>((resolve, reject) => reader.readEntries(resolve, reject));

const fileOf = (entry: FileEntryLike) => new Promise<File>((resolve, reject) => entry.file(resolve, reject));

/**
 * フォルダーの中のファイルを、サブフォルダーも含めて集める。ファイル名は 'docs/a.pdf' のような相対パスにする
 * （ネイティブのフォルダー選択と同じく、フォームにもその名前で送られる）。隠しファイルは除く。
 */
export async function filesInFolder(folder: DirectoryEntryLike): Promise<File[]> {
  const reader = folder.createReader();
  const entries: EntryLike[] = [];
  // readEntries は一度に全部を返さないことがあるので、空になるまで読む
  for (let batch = await readBatch(reader); batch.length; batch = await readBatch(reader)) entries.push(...batch);
  const nested = await Promise.all(
    entries
      .filter(entry => !isHidden(entry.name))
      .map(async entry => {
        if (entry.isDirectory) return filesInFolder(entry as DirectoryEntryLike);
        const file = await fileOf(entry as FileEntryLike);
        const path = entry.fullPath.replace(/^\//, '');
        return [new File([file], path, { type: file.type, lastModified: file.lastModified })];
      }),
  );
  return nested.flat();
}
