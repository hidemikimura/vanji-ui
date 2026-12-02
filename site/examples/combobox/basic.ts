// title: 絞り込んで 1 つ選ぶ（読み・グループ）
import { html, signal } from '@hidemikimura/vanji';
import { Combobox, Field, Stack, type ComboboxOption } from '@hidemikimura/vanji-ui';

// 同じ group の項目は続けて並べる（グループごとに見出しが付く）
const PREFS: ComboboxOption[] = [
  { value: 'hokkaido', label: '北海道', keywords: 'ほっかいどう hokkaido', group: '北海道・東北' },
  { value: 'miyagi', label: '宮城県', keywords: 'みやぎ miyagi', group: '北海道・東北' },
  { value: 'tokyo', label: '東京都', keywords: 'とうきょう tokyo', group: '関東' },
  { value: 'kanagawa', label: '神奈川県', keywords: 'かながわ kanagawa', group: '関東' },
  { value: 'saitama', label: '埼玉県', keywords: 'さいたま saitama', group: '関東' },
  { value: 'aichi', label: '愛知県', keywords: 'あいち aichi', group: '中部' },
  { value: 'osaka', label: '大阪府', keywords: 'おおさか osaka', group: '近畿' },
  { value: 'kyoto', label: '京都府', keywords: 'きょうと kyoto', group: '近畿' },
  { value: 'fukuoka', label: '福岡県', keywords: 'ふくおか fukuoka', group: '九州・沖縄' },
  { value: 'okinawa', label: '沖縄県', keywords: 'おきなわ okinawa', group: '九州・沖縄' },
];

export default () => {
  const pref = signal('');
  return Stack({ gap: 3 }, [
    Field({ label: '都道府県', hint: '「とうきょう」「トウキョウ」「ｔｏｋｙｏ」でも探せます' }, f =>
      Combobox({ ...f, value: pref, options: PREFS, placeholder: '入力して探す', clearable: true }),
    ),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">値: ${pref() || '（未選択）'}</p>`,
  ]);
};
