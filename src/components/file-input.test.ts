import { signal } from '@hidemikimura/vanji';
import { describe, expect, test, vi } from 'vitest';
import { $, render } from '../test-utils';
import { FileInput } from './file-input/file-input';
import { acceptsFile, formatBytes, screenFiles } from './file-input/file-rules';

const file = (name: string, size = 10, type = '') => new File([new Uint8Array(size)], name, { type });
const drop = (zone: Element, files: File[]) => {
  const event = new Event('drop', { bubbles: true, cancelable: true }) as Event & { dataTransfer: unknown };
  Object.defineProperty(event, 'dataTransfer', { value: { files, items: [] } });
  zone.dispatchEvent(event);
};
const zoneOf = (host: HTMLElement) => $(host, '.border-dashed');

describe('file rules', () => {
  test('formatBytes', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.0 MB');
    expect(formatBytes(20 * 1024 * 1024)).toBe('20 MB');
  });

  test('acceptsFile handles extensions and mime wildcards', () => {
    expect(acceptsFile('.pdf,image/*', { name: 'a.PDF', type: 'application/pdf' })).toBe(true);
    expect(acceptsFile('.pdf,image/*', { name: 'a.png', type: 'image/png' })).toBe(true);
    expect(acceptsFile('.pdf,image/*', { name: 'a.txt', type: 'text/plain' })).toBe(false);
    expect(acceptsFile(undefined, { name: 'a', type: '' })).toBe(true);
  });

  test('screenFiles gives reasons', () => {
    const result = screenFiles([file('a.pdf', 5), file('b.pdf', 50), file('c.txt'), file('d.pdf')], { accept: '.pdf', maxSize: 20, maxFiles: 2, existing: 1 });
    expect(result.accepted.map(f => f.name)).toEqual(['a.pdf']);
    expect(result.rejected.map(r => [r.file.name, r.reason])).toEqual([['b.pdf', 'size'], ['c.txt', 'type'], ['d.pdf', 'count']]);
  });
});

describe('FileInput', () => {
  test('adds dropped files, rejects with reasons and removes', () => {
    const files = signal<readonly File[]>([]);
    const onReject = vi.fn();
    const host = render(() => FileInput({ files, multiple: true, accept: '.pdf', maxSize: 100, onReject }));
    expect(host.textContent).toContain('対応形式: .pdf');
    drop(zoneOf(host), [file('a.pdf'), file('b.png', 10, 'image/png'), file('c.pdf', 500)]);
    expect(files().map(f => f.name)).toEqual(['a.pdf']);
    expect(onReject).toHaveBeenCalledTimes(2);
    const items = [...host.querySelectorAll('li')];
    expect(items.map(li => li.dataset.status)).toEqual(['ready', 'rejected', 'rejected']);
    expect(items[1].textContent).toContain('対応していないファイル形式です');
    expect(items[2].textContent).toContain('サイズが 100 B を超えています');
    $<HTMLButtonElement>(items[0], 'button[aria-label="a.pdf を削除"]').click();
    expect(files()).toEqual([]);
  });

  test('single mode replaces the file', () => {
    const files = signal<readonly File[]>([]);
    const host = render(() => FileInput({ files }));
    drop(zoneOf(host), [file('a.txt'), file('b.txt')]);
    drop(zoneOf(host), [file('c.txt')]);
    expect(files().map(f => f.name)).toEqual(['c.txt']);
  });

  test('uploads with progress, then exposes the returned value', async () => {
    let finish!: (v: string) => void;
    const upload = vi.fn((_f: File, ctx: { onProgress: (p: number) => void }) => {
      ctx.onProgress(40);
      return new Promise<string>(resolve => (finish = resolve));
    });
    const host = render(() => FileInput({ upload, name: 'attachments' }));
    drop(zoneOf(host), [file('a.pdf')]);
    const item = $(host, 'li');
    expect(item.dataset.status).toBe('uploading');
    expect(item.textContent).toContain('アップロード中 40%');
    finish('file-123');
    await Promise.resolve();
    await Promise.resolve();
    expect(item.dataset.status).toBe('done');
    expect($<HTMLInputElement>(host, 'input[type=hidden]').value).toBe('file-123');
  });

  test('failed uploads can be retried', async () => {
    const upload = vi.fn().mockRejectedValueOnce(new Error('x')).mockResolvedValueOnce('ok');
    const host = render(() => FileInput({ upload }));
    drop(zoneOf(host), [file('a.pdf')]);
    await new Promise(r => setTimeout(r));
    expect($(host, 'li').dataset.status).toBe('error');
    $<HTMLButtonElement>(host, 'button[aria-label="a.pdf を再試行"]').click();
    await new Promise(r => setTimeout(r));
    expect($(host, 'li').dataset.status).toBe('done');
  });
});
