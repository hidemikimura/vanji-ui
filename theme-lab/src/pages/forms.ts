import { computed, html, signal } from '@hidemikimura/vanji';
import { Button, Card, Checkbox, ColorInput, Combobox, DateInput, DualListbox, Field, FileInput, Grid, Input, PageHeader, RadioGroup, Select, Stack, Switch, Textarea, toast } from '@hidemikimura/vanji-ui';

const PREFS = [
  { value: 'tokyo', label: '東京', keywords: 'とうきょう', group: '関東' },
  { value: 'kanagawa', label: '神奈川', keywords: 'かながわ', group: '関東' },
  { value: 'osaka', label: '大阪', keywords: 'おおさか', group: '関西' },
  { value: 'kyoto', label: '京都', keywords: 'きょうと', group: '関西' },
  { value: 'fukuoka', label: '福岡', keywords: 'ふくおか', group: '九州' },
];

export function formsPage() {
  const name = signal('');
  const email = signal('yamada@example');
  const submitted = signal(true);
  const nameError = computed(() => (submitted() && !name().trim() ? '名前を入力してください' : ''));
  const emailError = computed(() => (submitted() && !/^\S+@\S+\.\S+$/.test(email()) ? 'メールアドレスの形式で入力してください' : ''));
  return html`<div class="page">
    ${PageHeader({ heading: '入力フォーム', description: 'すべての入力部品と、必須・エラー・無効の表示' })}
    ${Card({ header: html`<strong>基本情報</strong>`, footer: Stack({ direction: 'horizontal', gap: 2, justify: 'end' }, [Button({}, '下書き'), Button({ variant: 'primary', onClick: () => (submitted.set(true), toast.warning('入力内容を確かめてください')) }, '登録')]) }, Stack({ gap: 4 }, [
      Grid({ minColumnWidth: '16rem' }, [
        Field({ label: '名前', required: true, error: nameError }, f => Input({ ...f, value: name })),
        Field({ label: 'メールアドレス', required: true, error: emailError, hint: '連絡に使います' }, f => Input({ ...f, type: 'email', value: email })),
        Field({ label: '会社名' }, f => Input({ ...f, placeholder: '任意' })),
        Field({ label: '顧客番号（変更できません）' }, f => Input({ ...f, value: 'C-0042', disabled: true })),
      ]),
      Field({ label: '役割' }, f => Select({ ...f, placeholder: true, options: [{ value: 'admin', label: '管理者' }, { value: 'editor', label: '編集者' }] })),
      Field({ label: 'プラン' }, f => RadioGroup({ ...f, value: 'standard', orientation: 'horizontal', options: [{ value: 'free', label: '無料' }, { value: 'standard', label: 'スタンダード', description: '月 1,000 円' }, { value: 'pro', label: 'プロ', disabled: true }] })),
      Field({ label: '表示' }, f => RadioGroup({ ...f, value: 'list', appearance: 'segmented', options: [{ value: 'list', label: '一覧' }, { value: 'card', label: 'カード' }] })),
      Field({ label: 'メモ' }, f => Textarea({ ...f, placeholder: '任意', rows: 3 })),
      Switch({ checked: true }, 'お知らせのメールを受け取る'),
      Switch({ disabled: true }, '無効のスイッチ'),
      Checkbox({ checked: true }, '利用規約に同意する'),
      Checkbox({ indeterminate: true }, '一部だけ選ばれた状態'),
      Checkbox({ invalid: true }, 'エラーのチェックボックス'),
    ]))}
    ${Grid({ minColumnWidth: '20rem', gap: 6 }, [
      Card({ header: html`<strong>日付・色・地域</strong>` }, Stack({ gap: 4 }, [
        Field({ label: '開始日' }, f => DateInput({ ...f, value: '2026-09-29' })),
        Field({ label: '期間' }, f => DateInput({ ...f, value: '2026-09-01/2026-09-10', range: true })),
        Field({ label: 'テーマ色' }, f => ColorInput({ ...f, value: '#4f46e5' })),
        Field({ label: '都道府県' }, f => Combobox({ ...f, options: PREFS, clearable: true, placeholder: '選択または入力' })),
        Field({ label: '配送先（複数）' }, f => Combobox({ ...f, options: PREFS, multiple: true, values: ['tokyo', 'osaka'], reorderable: true })),
      ])),
      Card({ header: html`<strong>添付</strong>` }, FileInput({ multiple: true, accept: '.pdf,image/*', maxSize: 5 * 1024 * 1024, preview: true })),
    ])}
    ${Card({ header: html`<strong>権限</strong>` }, DualListbox({ label: '権限', options: [{ value: 'read', label: '閲覧' }, { value: 'write', label: '編集' }, { value: 'delete', label: '削除' }, { value: 'admin', label: '管理' }], values: ['read'], moveAll: true }))}
  </div>`;
}
