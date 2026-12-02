// title: 複数選択・上限・並べ替え（multiple・maxItems・reorderable）
import { html, signal } from '@hidemikimura/vanji';
import { Combobox, Field, Stack } from '@hidemikimura/vanji-ui';

const MEMBERS = [
  { value: 'u01', label: '山田 太郎', keywords: 'やまだ たろう yamada' },
  { value: 'u02', label: '佐藤 花子', keywords: 'さとう はなこ sato' },
  { value: 'u03', label: '鈴木 一郎', keywords: 'すずき いちろう suzuki' },
  { value: 'u04', label: '高橋 美咲', keywords: 'たかはし みさき takahashi' },
  { value: 'u05', label: '田中 健', keywords: 'たなか けん tanaka' },
  { value: 'u06', label: '伊藤 さくら', keywords: 'いとう さくら ito' },
];

export default () => {
  const approvers = signal<readonly string[]>(['u02', 'u01']);
  return Stack({ gap: 3 }, [
    Field({ label: '承認者', hint: '3 人まで。承認する順に並べ替えられます（ドラッグ、または Alt + ← →）' }, f =>
      Combobox({ ...f, multiple: true, values: approvers, options: MEMBERS, maxItems: 3, reorderable: true, placeholder: '名前で探す' }),
    ),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">値: ${approvers().join(' → ') || '（なし）'}</p>`,
  ]);
};
