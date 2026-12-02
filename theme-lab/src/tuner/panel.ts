import { html, signal } from '@hidemikimura/vanji';
import { Button, Dialog, Field, Icon, Input, Select, Textarea } from '@hidemikimura/vanji-ui';
import { swatch } from '@hidemikimura/vanji-ui/icons';
import { CATALOG, type Entry, type Group } from '../catalog.ts';
import { themeVersion } from '../lab-events.ts';
import { activeScheme } from '../scheme.ts';
import { editor } from './editors.ts';
import {
  applyPreset,
  copyThemeCss,
  DENSITIES,
  downloadThemeCss,
  mergedThemeCss,
  densityChoice,
  duplicatesNow,
  generateDark,
  generateScale,
  overrides,
  resetAll,
  themeChoice,
  THEMES,
} from './state.ts';

const TOTAL = CATALOG.reduce((n, g) => n + g.entries.length, 0);

/** テーマ調整パネル。値をその場で試す（ブラウザの中だけ。決めた値は theme.css に書く） */
export function TunerPanel() {
  const open = signal(false);
  const query = signal('');
  /** コピーできなかったときに、全体を見せて手で写せるようにする */
  const exportOpen = signal(false);
  const exportText = signal('');
  const copy = async () => {
    if (await copyThemeCss()) return;
    exportText.set(mergedThemeCss());
    exportOpen.set(true);
  };
  /** 開いているまとまり（開いたものだけ入力欄を作る。数百の入力欄を一度に作らないため） */
  const expanded = signal<ReadonlySet<string>>(new Set([CATALOG[0]!.title]));

  const matches = (entry: Entry) => {
    const q = query().trim().toLowerCase();
    return !q || entry.label.toLowerCase().includes(q) || entry.name.toLowerCase().includes(q);
  };
  const isOpen = (group: Group) => query().trim() !== '' || expanded().has(group.title);
  const toggle = (group: Group, event: Event) => {
    const now = (event.currentTarget as HTMLDetailsElement).open;
    const next = new Set(expanded());
    if (now) next.add(group.title);
    else next.delete(group.title);
    expanded.set(next);
  };

  const row = (group: Group, entry: Entry) => {
    const compact = !!group.scale || entry.name.includes('neutral-');
    const layout = entry.kind === 'shadow' ? 'lab-row lab-row-stack' : compact ? 'lab-row' : 'lab-row lab-row-wide';
    return html`<div class=${layout}>
      <span class="lab-label">${entry.label}${entry.opt ? '（上級）' : ''}${compact ? null : html`<code>${entry.name.replace('--vj-', '')}</code>`}</span>
      ${editor(group, entry)}
    </div>`;
  };

  const group = (g: Group) => {
    const entries = () => g.entries.filter(matches);
    return html`<details class="lab-group" ?hidden=${entries().length === 0} .open=${isOpen(g)} @toggle=${(e: Event) => toggle(g, e)}>
      <summary>${g.title} <span class="lab-count">${entries().length} 件</span></summary>
      ${g.note ? html`<p class="lab-note">${g.note}</p>` : null}
      ${g.scale ? Button({ size: 'sm', onClick: () => generateScale(g) }, '600 の色から段階を作る') : null}
      ${isOpen(g) ? entries().map(entry => row(g, entry)) : null}
    </details>`;
  };

  const duplicateWarning = () => {
    themeVersion();
    const dup = duplicatesNow();
    if (!dup.length) return null;
    return html`<p class="lab-warn" role="alert"><strong>theme.css に、同じ変数が複数回書かれています（${dup.length} 種類）。</strong>いちばん下の行だけが効きます。<code>npm run tidy</code> で整理するか、「theme.css をコピー」で整理した全体を取り出せます。例: ${dup.slice(0, 3).map(d => d.name.replace('--vj-', '')).join('・')}</p>`;
  };

  const presetField = (label: string, hint: () => string, choice: () => string, list: typeof THEMES, kind: 'theme' | 'density') =>
    Field({ label, hint: () => hint() }, f =>
      Select({ ...f, size: 'sm', value: choice, options: [{ value: '', label: '使わない（いまの theme.css）' }, ...list.map(p => ({ value: p.name, label: p.name }))], onChange: value => applyPreset(kind, value) }),
    );

  const schemeLabel = () => (themeVersion(), activeScheme() === 'dark' ? 'ダーク' : 'ライト');
  const panel = html`<section class="lab-panel" aria-label="テーマ調整">
    <header class="lab-panel-head">テーマ調整（試し用・${TOTAL} 項目）</header>
    <div class="lab-panel-search">${Input({ size: 'sm', type: 'search', label: '変数を探す', placeholder: '変数を探す（例: shadow・角丸・ボタン）', value: query })}</div>
    <div class="lab-panel-body">
      ${duplicateWarning()}
      <p class="lab-note" role="status">いまは<strong>${schemeLabel()}</strong>の色を表示しています。色を選ぶと、<strong>このモードの色だけ</strong>が変わります（ヘッダーの右で切り替え）。段階（50〜950）は、両方のモードで同じです。</p>
      <div class="lab-actions">${Button({ size: 'sm', onClick: generateDark }, 'ライトからダークを作る')}<span class="lab-note">ライトで変えた分を、既定のダークに引き継ぎます（手で直したダークの色は残す）</span></div>
      <div class="lab-start" role="group" aria-label="出発点">
        ${presetField('既製のテーマから始める', () => THEMES.find(t => t.name === themeChoice())?.description ?? '主色・灰色・角丸を、そのテーマの値にする', themeChoice, THEMES, 'theme')}
        ${presetField('余白の段階', () => DENSITIES.find(d => d.name === densityChoice())?.description ?? '余白の基準と、ボタン・入力欄の高さを、その段階の値にする', densityChoice, DENSITIES, 'density')}
      </div>
      <p class="lab-warn">ここで変えた値は<strong>このブラウザの中だけ</strong>で、theme.css を保存すると破棄されます。決めた値は「theme.css をコピー」で、<code>theme.css</code> の中身を<strong>置き換えて</strong>ください（末尾に足すと、同じ変数が重なります）。入力欄を空にすると、その変更を取り消します。</p>
      ${CATALOG.map(group)}
    </div>
    <footer class="lab-panel-foot">
      ${Button({ size: 'sm', variant: 'primary', disabled: () => overrides().size === 0 && (themeVersion(), duplicatesNow().length === 0), onClick: () => void copy() }, 'theme.css をコピー')}
      ${Button({ size: 'sm', disabled: () => overrides().size === 0, onClick: () => resetAll() }, '試した変更を破棄')}
      <span class="lab-note">${overrides().size} 件</span>
    </footer>
  </section>`;

  const exportDialog = Dialog(
    {
      open: exportOpen,
      heading: 'theme.css の全体',
      size: 'lg',
      footer: [Button({ onClick: downloadThemeCss }, 'ファイルとして保存'), Button({ variant: 'primary', onClick: () => exportOpen.set(false) }, '閉じる')],
    },
    html`<div class="lab-stacked"><p class="lab-note">ブラウザがクリップボードへの書き込みを許さなかったので、ここに全体を出しました。全部を選んでコピーし、<code>theme.css</code> の中身を置き換えるか、ファイルとして保存してください。</p>${Textarea({ label: 'theme.css の全体', value: exportText, readonly: true, rows: 16, class: 'lab-code' })}</div>`,
  );

  return html`<div class="lab-tuner">${exportDialog}
    ${open() ? panel : null}
    ${Button({ variant: 'primary', class: 'lab-fab', expanded: open, prefix: Icon({ icon: swatch, size: 'sm' }), onClick: () => open.set(!open()) }, 'テーマ調整')}
  </div>`;
}
