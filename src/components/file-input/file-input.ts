import { each, html, onCleanup, signal } from '@hidemikimura/vanji';
import { arrowPath, arrowUpTray, document as documentIcon, xMark } from '../../icons/heroicons';
import { renderIcon } from '../../icons/render';
import { flag, optional, type ControlProps } from '../../internal/control';
import { t } from '../../internal/i18n';
import { cx, isWritable, read, uid, type MaybeReactive } from '../../internal/props';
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

export interface FileInputProps extends ControlProps {
  /** 選んだファイル。書き込めるシグナルを渡すと双方向（断ったファイルは入らない）。 */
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
  /** 条件に合わず断ったファイルと理由（type・size・count）。 */
  onReject?: (file: File, reason: RejectReason) => void;
  /** アップロードの状態が変わったとき（全部の項目）。 */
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
  const entries = signal<readonly FileEntry[]>((read(props.files) ?? []).map(file => ({ id: nextId++, file, status: 'ready', progress: 0 })));
  const dragging = signal(false);
  const controllers = new Map<number, AbortController>();
  const previews = new Map<number, string>();
  let picker!: HTMLInputElement;
  let carrier!: HTMLInputElement;

  const kept = () => entries().filter(e => e.status !== 'rejected');
  const files = () => kept().map(e => e.file);
  const update = (entryId: number, patch: Partial<FileEntry>) => entries.update(list => list.map(e => (e.id === entryId ? { ...e, ...patch } : e)));
  const notify = () => {
    const list = files();
    if (isWritable<readonly File[]>(props.files)) props.files.set(list);
    props.onChange?.(list);
    props.onUploadChange?.(entries());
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
      value => !controller.signal.aborted && (update(entry.id, { status: 'done', progress: 100, value }), props.onUploadChange?.(entries())),
      () => !controller.signal.aborted && (update(entry.id, { status: 'error' }), props.onUploadChange?.(entries())),
    );
  };

  /** folders: 追加できなかったフォルダーの名前（multiple でない・読めなかった）。 */
  const add = (incoming: readonly File[], folders: readonly string[] = []) => {
    if (flag(props.disabled)) return;
    const base = props.multiple ? kept() : [];
    const { accepted, rejected } = screenFiles(props.multiple ? incoming : incoming.slice(0, 1), {
      accept: props.accept,
      maxSize: props.maxSize,
      maxFiles: props.multiple ? props.maxFiles : 1,
      existing: base.length,
    });
    const make = (file: File, status: UploadStatus, reason?: RejectReason): FileEntry => ({ id: nextId++, file, status, progress: 0, reason });
    const added = accepted.map(file => make(file, props.upload ? 'waiting' : 'ready'));
    const refused = [...rejected.map(r => make(r.file, 'rejected', r.reason))];
    for (const name of folders) refused.push(make(new File([], name), 'rejected', 'folder'));
    if (!props.multiple) for (const old of kept()) release(old.id);
    entries.update(list => [...(props.multiple ? list : list.filter(e => e.status === 'rejected')), ...added, ...refused]);
    for (const r of rejected) props.onReject?.(r.file, r.reason);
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
    entries.update(list => list.filter(e => e.id !== entry.id));
    if (entry.status !== 'rejected') notify();
    picker.focus();
  };
  onCleanup(() => {
    for (const entryId of [...controllers.keys(), ...previews.keys()]) release(entryId);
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
      <p class="m-0 text-fg">${dragging() ? t('file.dropActive') : t('file.drop')} <button type="button" class=${LINK_BUTTON} id=${id} aria-label=${optional(props.label)} aria-labelledby=${props.labelledBy ? `${props.labelledBy} ${id}` : null} aria-describedby=${optional(props.describedBy)} aria-invalid=${flag(props.invalid) ? 'true' : null} ?disabled=${flag(props.disabled)} @click=${() => picker.click()}>${t('file.browse')}</button></p>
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
    ${props.upload && props.name ? html`<span class="hidden">${each(kept().filter(e => e.status === 'done'), entry => html`<input type="hidden" name=${props.name} value=${entry.value ?? ''} />`, { key: 'id' })}</span>` : null}
  </div>`;
}
