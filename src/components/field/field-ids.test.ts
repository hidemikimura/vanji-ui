// Field の補足・誤りの id が、部品の内部の説明の id と重ならないこと（重なると、読み上げが別の文を読む）。
import { html, mount } from '@hidemikimura/vanji';
import { beforeEach, expect, test } from 'vitest';
import { ColorInput, DateInput, DualListbox, Field } from '../../index';

beforeEach(() => {
  document.body.innerHTML = '<div id="app"></div>';
});

const DESCRIPTION = { hint: '補足の文', error: '誤りの文' };
const CASES = {
  DateInput: () => Field({ label: '日付', ...DESCRIPTION }, control => DateInput({ ...control, value: '2026-12-31' })),
  ColorInput: () => Field({ label: '色', ...DESCRIPTION }, control => ColorInput({ ...control, value: '#ff0000' })),
  DualListbox: () => Field({ label: '列', ...DESCRIPTION }, control => DualListbox({ ...control, options: [{ value: 'a', label: 'A' }], values: [] })),
};

test.each(Object.entries(CASES))('%s の中の id は、Field の補足・誤りの id と重ならない', (_name, View) => {
  mount(() => html`<div>${View()}</div>`, document.getElementById('app')!);
  const ids = [...document.querySelectorAll('[id]')].map(el => el.id);
  expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
});
