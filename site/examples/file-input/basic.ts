// title: 形式・大きさ・数を制限する
import { html, signal } from '@hidemikimura/vanji';
import { Field, FileInput, Stack } from '@hidemikimura/vanji-ui';

const MB = 1024 * 1024;

export default () => {
  const files = signal<readonly File[]>([]);
  return Stack({ gap: 3 }, [
    Field({ label: '商品の画像', hint: 'PNG・JPEG、1 ファイル 2 MB まで、5 ファイルまで。フォルダーもドロップできます' }, f =>
      FileInput({ ...f, files, accept: 'image/png,image/jpeg', maxSize: 2 * MB, multiple: true, maxFiles: 5, preview: true }),
    ),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">選んだファイル: ${files().map(file => file.name).join(', ') || '（なし）'}</p>`,
  ]);
};
