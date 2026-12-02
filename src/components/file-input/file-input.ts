import { each, effect, html, onCleanup, onMount, signal, untrack } from '@hidemikimura/vanji';
import { arrowPath, arrowUpTray, document as documentIcon, xMark } from '../../icons/heroicons';
import { renderIcon } from '../../icons/render';
import { flag, optional, type ControlProps } from '../../internal/control';
import { t } from '../../internal/i18n';
import { cx, model, uid, type MaybeReactive } from '../../internal/props';
import { formatBytes, screenFiles, type RejectReason } from './file-rules';
import { entryOf, filesInFolder, type DirectoryEntryLike } from './folder';

export type UploadStatus = 'ready' | 'waiting' | 'uploading' | 'done' | 'error' | 'rejected';

export interface FileEntry {
  id: number;
  file: File;
  status: UploadStatus;
  /** アップロードの進み（0〜100）。 */
  progress: number;
  /** upload が返した値（サーバーの ID など）。 */
  value?: string;
  reason?: RejectReason;
}

export interface UploadContext {
  signal: AbortSignal;
  /** フォルダーから追加したファイルの相対パス（'docs/a.pdf'）。それ以外はファイル名。 */
  path: string;
  /** 進み（0〜100）を知らせる。 */
  onProgress: (percent: number) => void;
}

export interface FileInputProps extends Omit<ControlProps, 'size'> {
  /** 選んだファイル。書き込めるシグナルを渡すと双方向（断ったファイルは入らない）。外から書き換えると、一覧もそれに合わせる。 */
  files?: MaybeReactive<readonly File[]>;
  /** <input accept> と同じ書き方（'.pdf,image/*'）。 */
  accept?: string;
  /** 複数のファイルを選べる（フォルダーのドロップも受け付ける）。 */
  multiple?: boolean;
  /** 1 ファイルの最大サイズ（バイト）。 */
  maxSize?: number;
  /** ファイルの最大数（multiple のとき）。 */
  maxFiles?: number;
  /** 画像のサムネイルを出す（blob: の画像を許可する CSP が必要）。 */
  preview?: boolean;
  /** 追加したファイルを自動で送る。返した値がフォームに送られる（ファイルそのものは送られない）。 */
  upload?: (file: File, ctx: UploadContext) => Promise<string>;
  /** 受け付けたファイルが変わったとき。 */
  onChange?: (files: File[]) => void;
  /** 条件に合わず断ったファイルと理由（type・size・count・folder）。folder のときの file は、フォルダー名の空のファイル。 */
  onReject?: (file: File, reason: RejectReason) => void;
  /** 項目が変わるたび（追加・削除・アップロードの開始・進み・完了・失敗）。全部の項目を渡す。 */
  onUploadChange?: (entries: readonly FileEntry[]) => void;
}

const ZONE =
  'flex flex-col items-center gap-2 rounded-card border-2 border-dashed px-4 py-6 text-center text-sm transition-colors';
const LINK_BUTTON = 'rounded-sm font-semibold text-fg-link underline-offset-2 hover:underline cursor-pointer bg-transparent p-0 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
const ICON_BUTTON = 'inline-flex size-7 shrink-0 items-center justify-center rounded-md cursor-pointer text-fg-muted hover:bg-surface-sunken outline-none focus-visible:ring-2 focus-visible:ring-focus';
const REJECT_MESSAGE: Record<RejectReason, 'file.rejectType' | 'file.rejectSize' | 'file.rejectCount' | 'file.rejectFolder'> = {
  type: 'file.rejectType',
  size: 'file.rejectSize',
  count: 'file.rejectCount',
  folder: 'file.rejectFolder',
};


/** ファイルの添付。ドロップするか、ボタンから選ぶ。 */
export function FileInput(props: FileInputProps = {}) {
  const id = props.id ?? uid('file');
  let nextId = 1;
  const selected = model<readonly File[]>(props.files, []);
  const readyEntry = (file: File): FileEntry => ({ id: nextId++, file, status: 'ready', progress: 0 });
  const entries = signal<readonly FileEntry[]>(untrack(selected).map(readyEntry));
  const dragging = signal(false);
  /** 断ったファイルの読み上げ（次に追加するときに消す）。 */
  const announcement = signal('');
  const controllers = new Map<number, AbortController>();
  const previews = new Map<number, string>();
  let picker!: HTMLInputElement;
  let carrier!: HTMLInputElement;
  let browse!: HTMLButtonElement;

  const kept = () => entries().filter(e => e.status !== 'rejected');
  const files = () => kept().map(e => e.file);
  /** 項目を変える。変わるたびに onUploadChange で知らせる。 */
  const change = (fn: (list: readonly FileEntry[]) => readonly FileEntry[]) => {
    const next = fn(untrack(entries));
    entries.set(next);
    props.onUploadChange?.(next);
  };
  const update = (entryId: number, patch: Partial<FileEntry>) => change(list => list.map(e => (e.id === entryId ? { ...e, ...patch } : e)));
  const notify = () => {
    const list = untrack(files);
    selected.set(list);
    props.onChange?.(list);
    syncCarrier();
  };
  /** 外から files が書き換わったら、一覧を合わせる（同じファイルの項目は残す。断った項目は消す）。 */
  const adopt = (next: readonly File[]) => {
    const current = untrack(kept);
    if (current.length === next.length && current.every((e, i) => e.file === next[i])) return;
    // 同じファイルが 2 度あっても、項目は 1 つずつ使う
    const pool = [...current];
    const reused = next.map(file => {
      const index = pool.findIndex(e => e.file === file);
      return index < 0 ? readyEntry(file) : pool.splice(index, 1)[0];
    });
    for (const old of untrack(entries)) if (!reused.includes(old)) release(old.id);
    change(() => reused);
    syncCarrier();
  };
  /** 送信用の <input type=file> に、いまのファイルを入れる（upload がないとき）。 */
  const syncCarrier = () => {
    if (props.upload || !carrier || typeof DataTransfer !== 'function') return;
    const transfer = new DataTransfer();
    for (const file of files()) transfer.items.add(file);
    carrier.files = transfer.files;
  };

  const startUpload = (entry: FileEntry) => {
    if (!props.upload) return;
    const controller = new AbortController();
    controllers.set(entry.id, controller);
    update(entry.id, { status: 'uploading', progress: 0 });
    props.upload(entry.file, { signal: controller.signal, path: entry.file.name, onProgress: percent => update(entry.id, { progress: Math.round(Math.min(100, Math.max(0, percent))) }) }).then(
      value => !controller.signal.aborted && update(entry.id, { status: 'done', progress: 100, value }),
      () => !controller.signal.aborted && update(entry.id, { status: 'error' }),
    );
  };

  /** folders: 追加できなかったフォルダーの名前（multiple でない・読めなかった）。 */
  const add = (incoming: readonly File[], folders: readonly string[] = []) => {
    if (flag(props.disabled)) return;
    const base = props.multiple ? untrack(kept) : [];
    const { accepted, rejected } = screenFiles(props.multiple ? incoming : incoming.slice(0, 1), {
      accept: props.accept,
      maxSize: props.maxSize,
      maxFiles: props.multiple ? props.maxFiles : 1,
      existing: base.length,
    });
    const make = (file: File, status: UploadStatus, reason?: RejectReason): FileEntry => ({ id: nextId++, file, status, progress: 0, reason });
    const added = accepted.map(file => make(file, props.upload ? 'waiting' : 'ready'));
    const refused = [...rejected, ...folders.map(name => ({ file: new File([], name), reason: 'folder' as const }))];
    // 1 つだけのときは、受け付けたファイルがあれば置き換える（断ったものだけなら、今のファイルは残す）
    const replaced = !props.multiple && added.length > 0;
    if (replaced) for (const old of untrack(kept)) release(old.id);
    // 前回の断った表示は、新しい操作で消す
    const refusedEntries = refused.map(r => make(r.file, 'rejected', r.reason));
    change(list => [...(replaced ? [] : list.filter(e => e.status !== 'rejected')), ...added, ...refusedEntries]);
    announcement.set(refusedEntries.map(e => t('file.rejected', { name: nameOf(e), reason: statusText(e) })).join(' '));
    for (const r of refused) props.onReject?.(r.file, r.reason);
    if (added.length) notify();
    for (const entry of added) startUpload(entry);
  };
  const release = (entryId: number) => {
    controllers.get(entryId)?.abort();
    controllers.delete(entryId);
    const url = previews.get(entryId);
    if (url) URL.revokeObjectURL(url);
    previews.delete(entryId);
  };
  const remove = (entry: FileEntry) => {
    release(entry.id);
    change(list => list.filter(e => e.id !== entry.id));
    if (entry.status !== 'rejected') notify();
    browse.focus();
  };
  // 最初の files も、フォームで送られるようにする
  onMount(syncCarrier);
  onCleanup(() => {
    for (const entryId of [...controllers.keys(), ...previews.keys()]) release(entryId);
  });

  effect(() => {
    const next = selected();
    untrack(() => adopt(next));
  });

  const onPick = () => {
    add([...(picker.files ?? [])]);
    picker.value = '';
  };
  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    dragging.set(false);
    if (flag(props.disabled)) return;
    // 項目（フォルダーかどうか）は、イベントの中でしか読めないので先に取り出す
    const entries = [...(event.dataTransfer?.items ?? [])].filter(item => item.kind === 'file').map(entryOf);
    const files = [...(event.dataTransfer?.files ?? [])].filter((_, i) => !entries[i]?.isDirectory);
    const folders = entries.filter((entry): entry is DirectoryEntryLike => !!entry?.isDirectory);
    if (!folders.length) return add(files);
    if (!props.multiple) return add(files, folders.map(f => f.name));
    void Promise.all(folders.map(folder => filesInFolder(folder).then(found => ({ found, failed: '' }), () => ({ found: [] as File[], failed: folder.name })))).then(results =>
      add([...files, ...results.flatMap(r => r.found)], results.map(r => r.failed).filter(Boolean)),
    );
  };
  const onDragOver = (event: DragEvent) => {
    if (flag(props.disabled)) return;
    event.preventDefault();
    dragging.set(true);
  };

  const thumbnail = (entry: FileEntry) => {
    if (props.preview && entry.file.type.startsWith('image/') && typeof URL.createObjectURL === 'function') {
      const url = previews.get(entry.id) ?? URL.createObjectURL(entry.file);
      previews.set(entry.id, url);
      return html`<img src=${url} alt="" class="size-10 shrink-0 rounded-md object-cover" />`;
    }
    return html`<span class="inline-flex size-10 shrink-0 items-center justify-center rounded-md bg-surface-sunken text-fg-muted">${renderIcon(documentIcon, 'size-5')}</span>`;
  };
  const statusText = (entry: FileEntry) => {
    switch (entry.status) {
      case 'rejected':
        return entry.reason === 'size'
          ? t('file.rejectSize', { size: formatBytes(props.maxSize ?? 0) })
          : entry.reason === 'count'
            ? t('file.rejectCount', { count: props.maxFiles ?? 1 })
            : entry.reason === 'folder' && props.multiple
              ? t('file.folderError')
              : t(REJECT_MESSAGE[entry.reason ?? 'type']);
      case 'waiting':
        return t('file.waiting');
      case 'uploading':
        return t('file.uploading', { percent: entry.progress });
      case 'done':
        return t('file.done');
      case 'error':
        return t('file.error');
      default:
        return formatBytes(entry.file.size);
    }
  };
  const nameOf = (entry: FileEntry) => entry.file.name || t('file.rejectFolder');
  const hints = [
    props.accept && t('file.accept', { types: props.accept.split(',').map(s => s.trim()).join(', ') }),
    props.maxSize !== undefined && t('file.maxSize', { size: formatBytes(props.maxSize) }),
    props.multiple && props.maxFiles !== undefined && t('file.maxFiles', { count: props.maxFiles }),
  ].filter(Boolean).join(' / ');

  return html`<div class=${cx('vj-file-input flex flex-col gap-3', props.class)}>
    <div
      class=${cx(ZONE, dragging() ? 'border-primary-600 bg-surface-accent' : flag(props.invalid) ? 'border-invalid' : 'border-line-control', flag(props.disabled) && 'opacity-(--vj-opacity-disabled)')}
      @dragover=${onDragOver}
      @dragleave=${() => dragging.set(false)}
      @drop=${onDrop}
    >
      <span class="text-fg-muted">${renderIcon(arrowUpTray, 'size-6')}</span>
      <p class="m-0 text-fg">${dragging() ? t('file.dropActive') : t('file.drop')} <button type="button" class=${LINK_BUTTON} id=${id} ref=${(el: HTMLButtonElement) => (browse = el)} aria-label=${optional(props.label)} aria-labelledby=${props.labelledBy ? `${props.labelledBy} ${id}` : null} aria-describedby=${optional(props.describedBy)} aria-invalid=${flag(props.invalid) ? 'true' : null} ?disabled=${flag(props.disabled)} @click=${() => picker.click()}>${t('file.browse')}</button></p>
      ${hints ? html`<p class="m-0 text-xs text-fg-muted">${hints}</p>` : null}
      <input type="file" class="hidden" tabindex="-1" aria-hidden="true" accept=${props.accept ?? null} ?multiple=${!!props.multiple} ref=${(el: HTMLInputElement) => (picker = el)} @change=${onPick} />
      ${props.upload ? null : html`<input type="file" class="hidden" tabindex="-1" aria-hidden="true" name=${props.name ?? null} ?multiple=${!!props.multiple} ?required=${flag(props.required) && !files().length} ref=${(el: HTMLInputElement) => (carrier = el)} />`}
    </div>
    <ul class=${entries().length ? 'm-0 flex list-none flex-col gap-2 p-0' : 'hidden'} aria-label=${t('file.list')}>${each(entries(), entry => html`<li class=${cx('flex items-center gap-3 rounded-md p-2 ring-1 ring-inset', entry.status === 'rejected' || entry.status === 'error' ? 'ring-invalid/40 bg-surface-danger' : 'ring-line')} data-status=${entry.status}>
      ${thumbnail(entry)}
      <div class="flex min-w-0 flex-1 flex-col gap-1">
        <span class="truncate text-sm font-medium text-fg">${nameOf(entry)}</span>
        <span class=${cx('text-xs', entry.status === 'rejected' || entry.status === 'error' ? 'text-fg-danger' : 'text-fg-muted')}>${statusText(entry)}</span>
        ${entry.status === 'uploading' ? html`<span class="h-1 overflow-hidden rounded-full bg-surface-track"><span class="block h-full bg-primary-600 transition-[width]" style=${`width: ${entry.progress}%`}></span></span>` : null}
      </div>
      ${entry.status === 'error' ? html`<button type="button" class=${ICON_BUTTON} aria-label=${t('file.retry', { name: nameOf(entry) })} @click=${() => startUpload(entry)}>${renderIcon(arrowPath, 'size-4')}</button>` : null}
      <button type="button" class=${ICON_BUTTON} aria-label=${entry.status === 'uploading' ? t('file.cancel', { name: nameOf(entry) }) : t('file.remove', { name: nameOf(entry) })} @click=${() => remove(entry)}>${renderIcon(xMark, 'size-4')}</button>
    </li>`, { key: 'id' })}</ul>
    <span class="sr-only" role="status" aria-live="polite">${announcement()}</span>
    ${props.upload && props.name ? html`<span class="hidden">${each(kept().filter(e => e.status === 'done'), entry => html`<input type="hidden" name=${props.name} value=${entry.value ?? ''} />`, { key: 'id' })}</span>` : null}
  </div>`;
}
