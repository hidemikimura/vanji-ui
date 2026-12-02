import { effect, html, signal } from '@hidemikimura/vanji';
import { Button, ColorInput, Input, Select } from '@hidemikimura/vanji-ui';
import { SHADOW_PRESETS, WEIGHTS, type Entry, type Group } from '../catalog.ts';
import { isTransparentVar, varHex } from '../color.ts';
import { themeVersion } from '../lab-events.ts';
import { currentValue, setColor, setValue } from './state.ts';

/** いま効いている値（色・ライト / ダークが変わるたびに読み直す） */
const live = (name: string) => () => (themeVersion(), currentValue(name));

/** 色の入力欄。表示中のモードの色を出し、選ぶと、そのモードの側だけを変える */
function colorEditor(group: Group, entry: Entry, aria: string) {
  const transparent = () => (themeVersion(), !!currentValue(entry.name) && isTransparentVar(entry.name));
  // 入力欄の値は、テーマが変わるたびに、いまの色に合わせ直す（操作の途中はそのまま）
  const value = signal('');
  effect(() => {
    themeVersion();
    value.set(currentValue(entry.name) && !transparent() ? varHex(entry.name) : '');
  });
  // 色選択は透明度を持たない。透けぐあいの変数を持つ色は、その変数をかけて書く
  const apply = (hex: string) =>
    setColor(group, entry, entry.withOpacity && hex ? `color-mix(in oklab, ${hex} var(${entry.withOpacity}, 50%), transparent)` : hex);
  const picker = ColorInput({ size: 'sm', label: aria, value, onChange: apply });
  if (!entry.transparent) return picker;
  return html`<div class="lab-with-clear">${picker}${Button({ size: 'sm', label: `${aria}を透明にする`, disabled: transparent, onClick: () => setColor(group, entry, 'transparent') }, '透明')}</div>`;
}

/** 値の種類ごとの入力欄 */
export function editor(group: Group, entry: Entry) {
  const aria = `${group.title} ${entry.label}`;
  const onText = (value: string) => setValue(entry.name, value);
  switch (entry.kind) {
    case 'color':
      return colorEditor(group, entry, aria);
    case 'weight':
    case 'select': {
      const options = entry.kind === 'weight' ? WEIGHTS : entry.options!;
      return Select({
        size: 'sm',
        label: aria,
        placeholder: '（既定）',
        value: () => (options.includes(live(entry.name)()) ? live(entry.name)() : ''),
        options: options.map(o => ({ value: o, label: o })),
        onChange: onText,
      });
    }
    case 'shadow':
      return html`<div class="lab-stacked">
        ${Select({
          size: 'sm',
          label: `${aria}（プリセット）`,
          placeholder: 'プリセットから選ぶ',
          value: '',
          options: SHADOW_PRESETS.map(([label, value]) => ({ value, label })),
          onChange: (value, event) => {
            if (value) setValue(entry.name, value);
            (event.target as HTMLSelectElement).value = '';
          },
        })}
        ${Input({ size: 'sm', label: aria, value: live(entry.name), placeholder: '例: 0 4px 12px rgb(0 0 0 / 0.15)', onChange: onText })}
      </div>`;
    default:
      return Input({ size: 'sm', label: aria, value: live(entry.name), placeholder: entry.hint ?? '（既定）', onChange: onText });
  }
}
