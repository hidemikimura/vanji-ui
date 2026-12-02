// title: 一覧にない値を追加する（creatable）
import { html, signal } from '@hidemikimura/vanji';
import { Combobox, Field, Stack, toast, type ComboboxOption } from '@hidemikimura/vanji-ui';

const TAGS: ComboboxOption[] = [
  { value: 't1', label: 'VIP' },
  { value: 't2', label: 'リピーター' },
  { value: 't3', label: '法人' },
];

export default () => {
  const tags = signal<readonly string[]>(['t2']);
  let nextId = TAGS.length + 1;
  // サーバーに登録して ID を受け取る代わり
  const register = async (text: string): Promise<ComboboxOption> => {
    await new Promise(resolve => setTimeout(resolve, 300));
    toast.success(`タグ「${text}」を作りました`);
    return { value: `t${nextId++}`, label: text };
  };
  return Stack({ gap: 3 }, [
    Field({ label: '顧客のタグ', hint: '一覧にない名前を入力すると、新しいタグとして追加できます' }, f =>
      Combobox({ ...f, multiple: true, creatable: true, values: tags, options: TAGS, onCreate: register }),
    ),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">値: ${tags().join(', ') || '（なし）'}</p>`,
  ]);
};
