import './site.css';
import { mount } from '@hidemikimura/vanji';
import { Icon, type IconDef } from '@hidemikimura/vanji-ui';
import * as icons from '@hidemikimura/vanji-ui/icons';
import { mountExample } from './examples.ts';

const SCHEME_KEY = 'vj-docs-scheme';

// ---- 見本 ----
for (const el of document.querySelectorAll<HTMLElement>('.example-mount')) void mountExample(el, el.dataset.example!);

// 「見本」「ソース」のタブ（← → で移る）と「コピー」
for (const example of document.querySelectorAll<HTMLElement>('.example')) {
  const tabs = [...example.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
  const select = (tab: HTMLButtonElement, focus: boolean) => {
    for (const t of tabs) {
      const selected = t === tab;
      t.setAttribute('aria-selected', String(selected));
      t.tabIndex = selected ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')!)!.hidden = !selected;
    }
    if (focus) tab.focus();
  };
  for (const tab of tabs) {
    tab.addEventListener('click', () => select(tab, false));
    tab.addEventListener('keydown', event => {
      const i = tabs.indexOf(tab);
      const next = { ArrowRight: (i + 1) % tabs.length, ArrowLeft: (i - 1 + tabs.length) % tabs.length, Home: 0, End: tabs.length - 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(tabs[next]!, true);
    });
  }
  const status = example.querySelector<HTMLElement>('.example-status')!;
  example.querySelector('.example-copy')!.addEventListener('click', async () => {
    const source = example.querySelector<HTMLTemplateElement>('.example-raw')!.content.textContent ?? '';
    try {
      await navigator.clipboard.writeText(source);
      status.textContent = 'コピーしました';
    } catch {
      status.textContent = 'コピーできませんでした';
    }
    setTimeout(() => (status.textContent = ''), 2000);
  });
}

// ---- アイコンの一覧 ----
const iconDefs = icons as unknown as Record<string, IconDef>;
for (const el of document.querySelectorAll<HTMLElement>('[data-icon]')) {
  const def = iconDefs[el.dataset.icon!];
  if (def) mount(() => Icon({ icon: def, size: 'lg' }), el);
}

// ---- ライト・ダーク（OS に従う。押すと切り替えて、ブラウザに覚える） ----
const toggle = document.querySelector<HTMLButtonElement>('.scheme-toggle')!;
const isDark = () =>
  (document.documentElement.dataset.vjScheme ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark';
const syncToggle = () => {
  toggle.setAttribute('aria-pressed', String(isDark()));
  toggle.textContent = isDark() ? 'ライトにする' : 'ダークにする';
};
toggle.addEventListener('click', () => {
  const next = isDark() ? 'light' : 'dark';
  document.documentElement.dataset.vjScheme = next;
  try {
    localStorage.setItem(SCHEME_KEY, next);
  } catch {
    // 覚えられなくても、切り替えは動く
  }
  syncToggle();
});
syncToggle();

// 狭い画面では、メニューを畳んだ状態で始める
const nav = document.querySelector<HTMLDetailsElement>('.nav-toggle');
if (nav && matchMedia('(max-width: 767px)').matches) nav.open = false;
