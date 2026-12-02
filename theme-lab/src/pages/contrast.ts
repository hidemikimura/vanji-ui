import { computed, html } from '@hidemikimura/vanji';
import { Alert, Badge, Button, Card, PageHeader } from '@hidemikimura/vanji-ui';
import { contrastOfVars, type Scheme } from '../color.ts';
import { notifyThemeChange, themeVersion } from '../lab-events.ts';
import { PAIRS, v } from '../pairs.ts';

const SCHEMES: [Scheme, string][] = [
  ['light', 'ライト'],
  ['dark', 'ダーク'],
];

/** 文字と背景の組み合わせが基準（WCAG 2.2 AA）を満たすかを、いまの色で、ライトとダークの両方について計算する */
export function contrastPage() {
  const rows = computed(() => {
    themeVersion();
    return PAIRS.map(([fg, bg, min, use]) => ({
      fg,
      bg,
      min,
      use,
      results: SCHEMES.map(([scheme]) => {
        const ratio = contrastOfVars(v(fg), v(bg), scheme);
        return { ratio, ok: ratio !== null && ratio >= min };
      }),
    }));
  });
  const failures = () =>
    SCHEMES.map(([, label], i) => ({ label, count: rows().filter(r => !r.results[i]!.ok).length })).filter(n => n.count > 0);
  const summary = () =>
    failures().length
      ? `基準を満たしていない組み合わせがあります（${failures().map(n => `${n.label} ${n.count} 件`).join('・')}）。`
      : `すべて基準を満たしています（${rows().length} 件 × ライト・ダーク）。`;
  const cell = (fg: string, bg: string, scheme: Scheme, result: { ratio: number | null; ok: boolean }) =>
    html`<td><span class="sample" style=${`color-scheme: ${scheme}; color: var(${v(fg)}); background: var(${v(bg)})`}>あア Aa</span><span class="ratio">${result.ratio === null ? '—' : `${result.ratio.toFixed(2)}:1`}</span>${Badge({ variant: result.ok ? 'success' : 'danger', size: 'sm' }, result.ok ? '合格' : '不足')}</td>`;

  return html`<div class="page">
    ${PageHeader({ heading: 'コントラスト', description: '文字と背景の組み合わせが基準（WCAG 2.2 AA）を満たしているかを、いまの色で、ライトとダークの両方について計算します。色を変えると、自動で計算し直します。', actions: Button({ onClick: notifyThemeChange }, '再計算') })}
    <div>${failures().length ? Alert({ variant: 'danger' }, summary()) : Alert({ variant: 'success' }, summary())}</div>
    ${Card({}, html`<div style="overflow-x: auto"><table class="contrast">
      <thead><tr><th>用途</th><th>前景</th><th>背景</th><th>必要</th>${SCHEMES.map(([, label]) => html`<th>${label}</th>`)}</tr></thead>
      <tbody>${rows().map(r => html`<tr><td>${r.use}</td><td><code>${r.fg}</code></td><td><code>${r.bg}</code></td><td>${r.min}:1</td>${SCHEMES.map(([scheme], i) => cell(r.fg, r.bg, scheme, r.results[i]!))}</tr>`)}</tbody>
    </table></div>`)}
    <p class="muted">文字は 4.5:1、入力欄の枠・フォーカスリング・アイコンは 3:1 以上が目安です。</p>
  </div>`;
}
