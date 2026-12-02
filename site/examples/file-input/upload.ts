// title: 選んだらすぐアップロードする（upload）
import { html, signal } from '@hidemikimura/vanji';
import { Field, FileInput, Stack, type FileEntry, type UploadContext } from '@hidemikimura/vanji-ui';

const TICK_MS = 200;
const STEP = 10;

// サーバーへのアップロードの代わり。名前に「失敗」を含むファイルは途中で失敗する
const fakeUpload = (file: File, { signal, onProgress }: UploadContext) =>
  new Promise<string>((resolve, reject) => {
    let percent = 0;
    const timer = setInterval(() => {
      percent += STEP;
      onProgress(percent);
      if (file.name.includes('失敗') && percent >= 60) {
        clearInterval(timer);
        reject(new Error('upload failed'));
      } else if (percent >= 100) {
        clearInterval(timer);
        resolve(`file-${Math.random().toString(36).slice(2, 8)}`);
      }
    }, TICK_MS);
    // × で中止されたとき
    signal.addEventListener('abort', () => clearInterval(timer));
  });

export default () => {
  const entries = signal<readonly FileEntry[]>([]);
  const uploaded = () => entries().filter(e => e.status === 'done');
  return Stack({ gap: 3 }, [
    Field({ label: '添付資料', hint: 'アップロード中は × で中止、失敗したら ↻ でやり直せます' }, f =>
      FileInput({ ...f, name: 'attachments', multiple: true, upload: fakeUpload, onUploadChange: list => entries.set(list) }),
    ),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">送られる値: ${uploaded().map(e => e.value).join(', ') || '（なし）'}</p>`,
  ]);
};
