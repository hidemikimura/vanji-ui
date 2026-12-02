// コントラストを確かめる組み合わせ（コントラストのページと、テーマ調整の「ライトからダークを作る」が使う）

/** [前景の変数, 背景の変数, 必要な比, 用途]。トークン名（'text' など）か、'--' で始まる変数名 */
export type Pair = [fg: string, bg: string, min: number, use: string];

const STATUSES = ['success', 'warning', 'danger', 'info'] as const;

export const PAIRS: Pair[] = [
  ['text', 'surface', 4.5, '本文'],
  ['text', 'surface-muted', 4.5, 'ページ背景上の本文'],
  ['text', 'surface-overlay', 4.5, 'メニュー・ダイアログの本文'],
  ['text-muted', 'surface', 4.5, '補助の文字'],
  ['text-muted', 'surface-muted', 4.5, '補助の文字（ページ背景）'],
  ['text-muted', 'surface-overlay', 4.5, 'メニュー・ダイアログの補助の文字'],
  ['text', 'surface-sunken', 4.5, 'カンバンの列・沈んだ背景の文字'],
  ['text', 'item-hover', 4.5, 'メニュー・候補の項目の hover'],
  ['text-danger', 'item-hover', 4.5, 'メニューの危険な項目の hover'],
  ['text-danger', 'surface', 4.5, 'フィールドのエラー'],
  ['text-accent', 'surface', 4.5, 'タブの選択中・カンバンの「ここに移動」'],
  ['text-accent', 'surface-accent', 4.5, '現在のページ・primary バッジ・選んだ項目'],
  ['text', 'surface-accent-strong', 4.5, 'アバターの頭文字の背景の上の本文'],
  ['icon-accent', 'surface', 3, '並べ替えの印・タブの下線'],
  ['icon-accent', 'surface-overlay', 3, '候補の選択中の印'],
  ['ring-control', 'surface', 3, '入力欄・チェックボックスの枠（非文字 3:1）'],
  ['ring-control', 'surface-sunken', 3, 'カンバンの「ここに移動」の枠'],
  ['text-on-primary', 'surface-inverse', 4.5, 'ツールチップ（既定）・info バナー'],
  ['text-placeholder', 'surface', 4.5, 'プレースホルダー'],
  ['text-link', 'surface', 4.5, 'リンク'],
  ['text-on-primary', 'primary-600', 4.5, '主ボタン・選んだ日'],
  ['text-on-primary', 'primary-500', 4.5, '主ボタン（hover）'],
  ['text-on-primary', 'danger-600', 4.5, 'danger ボタン・danger バナー'],
  ['text-on-primary', 'danger-700', 4.5, 'danger ボタン（hover）'],
  ['ring-focus', 'surface', 3, 'フォーカスリング'],
  ['ring-focus', 'surface-muted', 3, 'フォーカスリング（ページ背景）'],
  ['ring-focus', 'surface-overlay', 3, 'フォーカスリング（メニュー・ダイアログ）'],
  ['ring-invalid', 'surface', 3, 'エラーの枠'],
  ['text-secondary', 'surface-sunken', 4.5, 'neutral バッジ'],
  ...STATUSES.flatMap((s): Pair[] => [
    [`text-${s}`, `surface-${s}`, 4.5, `${s} バッジ`],
    [`text-${s}-strong`, `surface-${s}`, 4.5, `${s} アラート`],
    [`icon-${s}`, `surface-${s}`, 3, `${s} アラートのアイコン`],
    [`icon-${s}`, 'surface-overlay', 3, `${s} 通知のアイコン`],
  ]),
  // 部品ごとの色（完全な変数名で書く）
  ['--vj-tooltip-text', '--vj-tooltip-bg', 4.5, 'ツールチップ'],
  ['--vj-app-shell-header-text', '--vj-app-shell-header-bg', 4.5, 'ヘッダーの文字'],
  ['--vj-sidebar-nav-text', '--vj-app-shell-sidebar-bg', 4.5, 'サイドバーの項目の文字'],
  ['--vj-sidebar-nav-text', '--vj-sidebar-nav-hover-bg', 4.5, 'サイドバーの項目（hover）'],
  ['--vj-sidebar-nav-current-text', '--vj-sidebar-nav-current-bg', 4.5, '現在のページの項目'],
  ['--vj-sidebar-nav-icon-color', '--vj-app-shell-sidebar-bg', 3, 'サイドバーのアイコン'],
  ['--vj-sidebar-nav-ring-focus', '--vj-app-shell-sidebar-bg', 3, 'サイドバーのフォーカスの輪郭'],
];

/** 'primary-600' のようなトークン名は --vj-color-… に、'--' で始まるものは、そのまま変数名にする */
export const v = (token: string): string => (token.startsWith('--') ? token : `--vj-color-${token}`);
