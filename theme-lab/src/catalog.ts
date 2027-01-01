// theme-lab で調整できる CSS 変数の一覧（カタログ）。調整パネルと theme.css と試験が、ここを元にそろう。
//
// - vanji-ui が効かせている変数は、すべてここに載せる（vanji-ui の試験 src/theme-lab-catalog.test.ts が、
//   部品とトークンに、載せ忘れ・載せすぎがないことを確かめる）。
// - トークン（tokens.css にある変数）の既定値は tokens.css から、部品の変数の既定値は def に書く。
// - `opt: true` の変数は、theme.css に「コメントアウトして」載せる。大きさ・種類ごとに既定値が違うなど、
//   1 つの値を指定すると、すべてに同じ値が効いてしまうため。使うときは、コメントを外して値を書く。
// - DOM に依存しない（試験からも読む）。

export type Kind =
  | 'color' // 色
  | 'length' // 長さ（0.5rem・8px など）
  | 'number' // 単位のない数（z-index・倍率など）
  | 'shadow' // 影（box-shadow の値。none で影なし）
  | 'weight' // 文字の太さ
  | 'select' // 選択肢（options）から選ぶ
  | 'text'; // そのほか（フォント・時間・イージングなど）

export interface Entry {
  name: string;
  label: string;
  kind: Kind;
  /** select の選択肢 */
  options?: string[];
  /** 入力欄に出す、例や補足 */
  hint?: string;
  /** 部品の変数の既定値（トークンは tokens.css の値を使うので書かない） */
  def?: string;
  /** theme.css ではコメントアウトして載せる（上の説明を参照） */
  opt?: boolean;
  /** 「透明」にすることに意味がある色（hover の背景など）。調整パネルに「透明」ボタンを出す */
  transparent?: boolean;
  /** 色を選ぶと、その色に「透けぐあい」の変数をかけて書く（色選択は透明度を持たないため）。変数名 */
  withOpacity?: string;
}

export interface Group {
  title: string;
  note: string;
  entries: Entry[];
  /** 段階（50〜950）を、600 の色から自動で作れる色の名前 */
  scale?: string;
}

export const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const scale = (name: string): Entry[] => STEPS.map(s => ({ name: `--vj-color-${name}-${s}`, label: String(s), kind: 'color' }));

/** 「透明」にして使う色の変数（hover の背景・ghost ボタンなど） */
const TRANSPARENT_OK = /(hover-bg|bg-hover|ghost-bg|button-ring|color-item-hover)$/;
interface Extra {
  def?: string;
  opt?: boolean;
  hint?: string;
  transparent?: boolean;
}
const c = (name: string, label: string, extra: Extra = {}): Entry => ({ name, label, kind: 'color', transparent: TRANSPARENT_OK.test(name), ...extra });
const len = (name: string, label: string, extra: Extra = {}): Entry => ({ name, label, kind: 'length', ...extra });
const radius = (name: string, label: string, def?: string): Entry => len(name, label, { def, hint: '例: 0.5rem・8px・9999px' });
const num = (name: string, label: string, extra: Extra = {}): Entry => ({ name, label, kind: 'number', ...extra });
const shadow = (name: string, label: string, extra: Extra = {}): Entry => ({ name, label, kind: 'shadow', ...extra });
const weight = (name: string, label: string, def?: string): Entry => ({ name, label, kind: 'weight', def });
const text = (name: string, label: string, extra: Extra = {}): Entry => ({ name, label, kind: 'text', ...extra });
const spacing = (n: number) => `calc(var(--vj-spacing) * ${n})`;

export const WEIGHTS = ['400', '500', '600', '700', '800'];
export const SHADOW_PRESETS: [label: string, value: string][] = [
  ['なし', 'none'],
  ['xs', 'var(--vj-shadow-xs)'],
  ['sm（既定）', 'var(--vj-shadow-sm)'],
  ['md', 'var(--vj-shadow-md)'],
  ['lg', 'var(--vj-shadow-lg)'],
];

export const CATALOG: Group[] = [
  // ---- 色の段階 ----
  { title: '主色 primary', note: '600 = 主ボタン・選んだ日・チェック / 500 = 主ボタンの hover / 50〜200 = 淡い強調', scale: 'primary', entries: scale('primary') },
  { title: 'ニュートラル neutral', note: '900 = 本文 / 500 = 補助の文字・入力欄の枠 / 300 = 区切り線 / 100 = 沈んだ背景 / 50 = ページの背景', entries: scale('neutral') },
  { title: '成功 success', note: '50 = 背景 / 600 = アイコン / 700・800 = 文字', scale: 'success', entries: scale('success') },
  { title: '警告 warning', note: '50 = 背景 / 300 = 警告のバナー / 600 = アイコン / 700・800 = 文字', scale: 'warning', entries: scale('warning') },
  { title: 'エラー danger', note: '600 = 枠・danger ボタン / 700・800 = 文字', scale: 'danger', entries: scale('danger') },
  { title: '情報 info', note: '50 = 背景 / 600 = アイコン / 700・800 = 文字', scale: 'info', entries: scale('info') },
  // ---- 意味の色 ----
  {
    title: '面・文字',
    note: '意味を持つ色（ふつうは、上の段階を参照しています）',
    entries: [
      c('--vj-color-surface', '面（カード・入力欄）'),
      c('--vj-color-surface-muted', 'ページの背景・表の見出し'),
      c('--vj-color-surface-sunken', '沈んだ背景（hover・カンバンの列）'),
      c('--vj-color-item-hover', 'メニュー・候補などの項目にマウスを重ねた背景'),
      c('--vj-color-surface-raised', '持ち上がった面（カンバンのカード）'),
      c('--vj-color-surface-overlay', 'ダイアログ・メニュー・通知の背景'),
      { ...c('--vj-color-backdrop', 'ダイアログの背後の暗幕（色を選んでも、濃さは保つ）'), withOpacity: '--vj-backdrop-opacity' },
      c('--vj-color-text', '本文'),
      c('--vj-color-text-secondary', '二番目の文字（neutral バッジ）'),
      c('--vj-color-text-muted', '補助の文字'),
      c('--vj-color-text-placeholder', 'プレースホルダー'),
      c('--vj-color-text-disabled', '無効の文字'),
      c('--vj-color-text-on-primary', '主ボタン・濃い背景の上の文字'),
      c('--vj-color-text-link', 'リンク'),
    ],
  },
  {
    title: '選択中・状態の色',
    note: '選んだもの・現在のページ・アラートやバッジの色',
    entries: [
      c('--vj-color-surface-accent', '選んだ行・現在のページ・primary バッジの背景'),
      c('--vj-color-surface-accent-strong', 'アバターの背景'),
      c('--vj-color-text-accent', '選んだタブ・現在のページの文字'),
      c('--vj-color-icon-accent', 'タブの下線・選択中の印'),
      c('--vj-color-surface-inverse', 'ツールチップ・info バナーの背景'),
      c('--vj-color-surface-track', 'スイッチ・進み具合の溝'),
      ...(['success', 'warning', 'danger', 'info'] as const).flatMap(s => [
        c(`--vj-color-surface-${s}`, `${s} の背景`),
        c(`--vj-color-text-${s}`, `${s} の文字（バッジ）`),
        c(`--vj-color-text-${s}-strong`, `${s} の濃い文字（アラート）`),
        c(`--vj-color-icon-${s}`, `${s} のアイコン`),
      ]),
    ],
  },
  {
    title: '枠・区切り線',
    note: '入力欄の枠は、背景との比 3:1 以上にする',
    entries: [
      c('--vj-color-ring', '枠（ダイアログ・メニュー）'),
      c('--vj-color-ring-control', '入力欄・チェックボックスの枠'),
      c('--vj-color-ring-card', 'カード・表の枠'),
      c('--vj-color-ring-divider', '区切り線'),
      c('--vj-color-ring-button', 'secondary ボタンの枠'),
      c('--vj-color-ring-focus', 'フォーカスリング'),
      c('--vj-color-ring-invalid', 'エラーの枠'),
    ],
  },
  // ---- 形 ----
  {
    title: '角丸（全体）',
    note: 'radius-scale を変えると、すべての角丸がその倍率になる',
    entries: [
      num('--vj-radius-scale', '倍率', { hint: '例: 0.5（小さく）・1（既定）・1.5（大きく）' }),
      radius('--vj-radius-sm', 'sm'),
      radius('--vj-radius-md', 'md'),
      radius('--vj-radius-lg', 'lg'),
      radius('--vj-radius-xl', 'xl'),
      radius('--vj-radius-control', 'ボタン・入力欄'),
      radius('--vj-radius-card', 'カード・アラート・表'),
      radius('--vj-radius-overlay', 'ダイアログ・メニュー・通知'),
    ],
  },
  {
    title: '高さ・余白',
    note: 'spacing は余白の基準（4px）。部品の余白は、この何倍か',
    entries: [
      len('--vj-spacing', '余白の基準', { hint: '例: 0.25rem' }),
      len('--vj-control-height-sm', 'ボタン・入力欄の高さ sm'),
      len('--vj-control-height-md', 'ボタン・入力欄の高さ md'),
      len('--vj-control-height-lg', 'ボタン・入力欄の高さ lg'),
    ],
  },
  {
    title: '影（全体）',
    note: 'none で影なし',
    entries: [
      shadow('--vj-shadow-xs', 'xs'),
      shadow('--vj-shadow-sm', 'sm（ボタン・入力欄・カード）'),
      shadow('--vj-shadow-md', 'md'),
      shadow('--vj-shadow-lg', 'lg'),
      shadow('--vj-shadow-raised', 'raised（カンバンのカード）'),
      shadow('--vj-shadow-overlay', 'overlay（ダイアログ・メニュー・通知）'),
    ],
  },
  {
    title: '文字',
    note: 'font-size-scale を変えると、すべての文字の大きさがその倍率になる',
    entries: [
      text('--vj-font-sans', '本文のフォント', { hint: '例: "Noto Sans JP", sans-serif' }),
      text('--vj-font-mono', '等幅のフォント（色・コード）'),
      weight('--vj-font-weight-normal', '太さ normal'),
      weight('--vj-font-weight-medium', '太さ medium（ラベル・バッジ）'),
      weight('--vj-font-weight-semibold', '太さ semibold（見出し）'),
      weight('--vj-font-weight-bold', '太さ bold'),
      num('--vj-font-size-scale', '大きさの倍率', { hint: '例: 0.875・1・1.125' }),
      len('--vj-font-size-xs', '大きさ xs'),
      len('--vj-font-size-sm', '大きさ sm（本文・入力欄）'),
      len('--vj-font-size-base', '大きさ base'),
      len('--vj-font-size-lg', '大きさ lg'),
      len('--vj-font-size-xl', '大きさ xl（ページの見出し）'),
    ],
  },
  {
    title: '動き・重なり・不透明度',
    note: '動きを減らす設定のときは、ほとんどの動きが止まる',
    entries: [
      text('--vj-duration-base', '動きの時間', { hint: '例: 150ms' }),
      text('--vj-ease-standard', '動きの緩急', { hint: '例: cubic-bezier(0.2, 0, 0, 1)' }),
      num('--vj-z-sticky', '重なり: 固定した見出し'),
      num('--vj-z-drawer', '重なり: ドロワー・読み込みの帯'),
      num('--vj-opacity-disabled', '無効の不透明度', { hint: '例: 0.5' }),
      text('--vj-backdrop-opacity', '暗幕の濃さ', { opt: true, def: '50%', hint: '既定はライト 50%・ダーク 70%' }),
    ],
  },
  // ---- 部品 ----
  {
    title: 'ボタン',
    note: '種類（primary・secondary・danger・ghost）ごとの背景',
    entries: [
      radius('--vj-button-radius', '角丸', 'var(--vj-radius-control)'),
      weight('--vj-button-font-weight', '文字の太さ', '600'),
      c('--vj-button-primary-bg', 'primary の背景', { def: 'var(--vj-color-primary-600)' }),
      c('--vj-button-primary-bg-hover', 'primary の背景（hover）', { def: 'var(--vj-color-primary-500)' }),
      c('--vj-button-secondary-bg', 'secondary の背景', { def: 'var(--vj-color-surface)' }),
      c('--vj-button-secondary-bg-hover', 'secondary の背景（hover）', { def: 'var(--vj-color-surface-muted)' }),
      c('--vj-button-danger-bg', 'danger の背景', { def: 'var(--vj-color-danger-600)' }),
      c('--vj-button-danger-bg-hover', 'danger の背景（hover）', { def: 'var(--vj-color-danger-700)' }),
      c('--vj-button-ghost-bg', 'ghost の背景', { def: 'transparent' }),
      c('--vj-button-ghost-bg-hover', 'ghost の背景（hover）', { def: 'var(--vj-color-surface-sunken)' }),
      shadow('--vj-pagination-shadow', 'ページ送りのボタンの影', { def: 'var(--vj-shadow-sm)' }),
      shadow('--vj-button-shadow', 'ボタンの影（ghost も含めて、すべて）', { opt: true, def: 'var(--vj-shadow-sm)' }),
      c('--vj-button-bg', '背景（すべての種類）', { opt: true, def: '#4f46e5' }),
      c('--vj-button-bg-hover', '背景 hover（すべての種類）', { opt: true, def: '#4338ca' }),
      c('--vj-button-fg', '文字（すべての種類）', { opt: true, def: '#ffffff' }),
      c('--vj-button-ring', '枠（すべての種類）', { opt: true, def: 'transparent' }),
      len('--vj-button-height', '高さ（すべての大きさ）', { opt: true, def: '2.25rem' }),
      len('--vj-button-padding-x', '左右の余白（すべての大きさ）', { opt: true, def: '0.75rem' }),
    ],
  },
  {
    title: '入力欄（テキスト・セレクト・候補・日付・色）',
    note: '入力欄の枠・背景・フォーカス',
    entries: [
      c('--vj-input-bg', '背景', { def: 'var(--vj-color-surface)' }),
      c('--vj-input-fg', '文字', { def: 'var(--vj-color-text)' }),
      c('--vj-input-placeholder', 'プレースホルダー', { def: 'var(--vj-color-text-placeholder)' }),
      c('--vj-input-ring', '枠', { def: 'var(--vj-color-ring-control)' }),
      c('--vj-input-ring-focus', '枠（フォーカス）', { def: 'var(--vj-color-ring-focus)' }),
      c('--vj-input-ring-invalid', '枠（エラー）', { def: 'var(--vj-color-ring-invalid)' }),
      radius('--vj-input-radius', '角丸', 'var(--vj-radius-control)'),
      shadow('--vj-input-shadow', '影', { def: 'var(--vj-shadow-sm)' }),
      c('--vj-switch-thumb-bg', 'スイッチの丸', { def: 'var(--vj-color-surface)' }),
      len('--vj-input-height', '高さ（すべての大きさ）', { opt: true, def: '2.25rem' }),
      len('--vj-input-padding-x', '左右の余白（すべての大きさ）', { opt: true, def: '0.75rem' }),
    ],
  },
  {
    title: 'カード・表',
    note: '',
    entries: [
      len('--vj-card-padding', 'カードの余白', { def: spacing(4) }),
      radius('--vj-card-radius', 'カードの角丸', 'var(--vj-radius-card)'),
      shadow('--vj-card-shadow', 'カードの影', { def: 'var(--vj-shadow-sm)' }),
      c('--vj-card-sticky-bg', '固定したヘッダー・フッターの背景', { def: 'var(--vj-color-surface)' }),
      len('--vj-card-sticky-offset', '固定したヘッダーの位置', { def: '0' }),
      { ...weight('--vj-card-heading-weight', 'ヘッダーの見出しの太さ（h1〜h6・strong・b）', 'inherit（strong・b は bolder）'), opt: true },
      len('--vj-table-max-height', '仮想スクロールの表の高さ', { def: '24rem' }),
    ],
  },
  {
    title: 'バッジ・アバター・タグ・アラート・バナー',
    note: 'バッジとバナーの色は種類ごとに違うので、上級にしてあります',
    entries: [
      radius('--vj-badge-radius', 'バッジの角丸', 'var(--vj-radius-md)'),
      c('--vj-badge-dot-color', 'バッジの丸の色', { def: 'currentColor' }),
      c('--vj-avatar-bg', 'アバターの背景', { def: 'var(--vj-color-surface-accent-strong)' }),
      c('--vj-avatar-text', 'アバターの文字', { def: 'var(--vj-color-text-accent)' }),
      radius('--vj-avatar-radius', 'アバターの角丸（四角）', 'var(--vj-radius-md)'),
      c('--vj-tag-bg', 'タグの背景', { def: 'var(--vj-color-surface)' }),
      c('--vj-tag-text', 'タグの文字', { def: 'var(--vj-color-text)' }),
      c('--vj-tag-border', 'タグの枠', { def: 'var(--vj-color-ring-control)' }),
      radius('--vj-tag-radius', 'タグの角丸', 'var(--vj-radius-sm)'),
      len('--vj-tag-group-gap', 'タグの間隔', { def: spacing(1.5) }),
      len('--vj-alert-padding', 'アラートの余白', { def: spacing(4) }),
      radius('--vj-alert-radius', 'アラートの角丸', 'var(--vj-radius-card)'),
      c('--vj-badge-bg', 'バッジの背景（すべての種類）', { opt: true, def: 'var(--vj-color-surface-sunken)' }),
      c('--vj-badge-text', 'バッジの文字（すべての種類）', { opt: true, def: 'var(--vj-color-text-secondary)' }),
      c('--vj-badge-border', 'バッジの枠（すべての種類）', { opt: true, def: 'transparent' }),
      len('--vj-avatar-size', 'アバターの大きさ（すべての大きさ）', { opt: true, def: '2rem' }),
      c('--vj-avatar-ring', 'アバターの輪（重ねたとき）', { opt: true, def: 'var(--vj-color-surface)' }),
      c('--vj-banner-bg', 'バナーの背景（すべての種類）', { opt: true, def: 'var(--vj-color-surface-inverse)' }),
      c('--vj-banner-text', 'バナーの文字（すべての種類）', { opt: true, def: 'var(--vj-color-text-on-primary)' }),
    ],
  },
  {
    title: 'ダイアログ・ドロワー・通知・メニュー・ポップオーバー',
    note: '',
    entries: [
      len('--vj-dialog-padding', 'ダイアログの余白', { def: spacing(4) }),
      radius('--vj-dialog-radius', 'ダイアログの角丸', 'var(--vj-radius-overlay)'),
      radius('--vj-drawer-radius', 'ドロワーの角丸', 'var(--vj-radius-overlay)'),
      radius('--vj-toast-radius', '通知の角丸', 'var(--vj-radius-overlay)'),
      radius('--vj-menu-radius', 'メニューの角丸', 'var(--vj-radius-overlay)'),
      radius('--vj-popover-radius', 'ポップオーバーの角丸', 'var(--vj-radius-overlay)'),
      len('--vj-popover-padding', 'ポップオーバーの余白', { def: spacing(4) }),
      len('--vj-popover-width', 'ポップオーバーの幅', { def: '20rem' }),
    ],
  },
  {
    title: 'ツールチップ・進み具合・ステッパー・仮の表示・空の状態',
    note: '',
    entries: [
      c('--vj-tooltip-bg', 'ツールチップの背景', { def: 'var(--vj-color-surface-inverse)' }),
      c('--vj-tooltip-text', 'ツールチップの文字', { def: 'var(--vj-color-text-on-primary)' }),
      radius('--vj-tooltip-radius', 'ツールチップの角丸', 'var(--vj-radius-md)'),
      c('--vj-progress-track', '進み具合の溝', { def: 'var(--vj-color-surface-track)' }),
      c('--vj-stepper-complete-color', 'ステッパーの済んだ段階', { def: 'var(--vj-color-primary-600)' }),
      c('--vj-stepper-upcoming-color', 'ステッパーのまだの段階の枠', { def: 'var(--vj-color-ring-control)' }),
      len('--vj-empty-state-padding', '空の状態の上下の余白', { def: spacing(10) }),
      len('--vj-icon-size', 'アイコンの大きさ（すべての大きさ）', { opt: true, def: '1.25rem' }),
      c('--vj-progress-fill', '進み具合の棒（すべての種類）', { opt: true, def: 'var(--vj-color-text-accent)' }),
      c('--vj-stepper-current-color', 'ステッパーの今の段階（文字と枠）', { opt: true, def: 'var(--vj-color-primary-600)' }),
      len('--vj-skeleton-width', '仮の表示の幅', { opt: true, def: '100%' }),
      len('--vj-skeleton-height', '仮の表示の高さ', { opt: true, def: '0.75rem' }),
    ],
  },
  {
    title: 'ページ見出し・パンくず',
    note: '',
    entries: [
      weight('--vj-page-header-heading-weight', '見出しの太さ', '600'),
      len('--vj-page-header-heading-size', '見出しの大きさ', { def: 'var(--vj-font-size-xl)' }),
      num('--vj-page-header-heading-line-height', '見出しの行の高さ', { def: '1.4', hint: '例: 1.4・2rem' }),
      len('--vj-page-header-heading-letter-spacing', '見出しの字間', { def: 'normal', hint: '例: -0.025em' }),
      len('--vj-page-header-description-size', '説明の大きさ', { def: 'var(--vj-font-size-sm)' }),
      num('--vj-page-header-description-line-height', '説明の行の高さ', { def: 'calc(1.25 / 0.875)', hint: '例: 1.7・1.5rem' }),
      { name: '--vj-breadcrumb-justify', label: 'パンくずの寄せ', kind: 'select', options: ['flex-start', 'center', 'flex-end'], def: 'flex-start' },
    ],
  },
  {
    title: 'ヘッダー・サイドバー',
    note: '暗くするときは、文字・アイコン・hover・現在のページの色も一緒に変えて、「コントラスト」ページで確かめる',
    entries: [
      c('--vj-app-shell-header-bg', 'ヘッダーの背景', { def: 'var(--vj-color-surface)' }),
      c('--vj-app-shell-header-text', 'ヘッダーの文字', { def: 'var(--vj-color-text)' }),
      len('--vj-app-shell-header-height', 'ヘッダーの高さ', { def: '3.5rem' }),
      c('--vj-app-shell-sidebar-bg', 'サイドバーの背景', { def: 'var(--vj-color-surface)' }),
      len('--vj-app-shell-sidebar-width', 'サイドバーの幅', { def: '16rem' }),
      len('--vj-app-shell-sidebar-collapsed-width', 'サイドバーの幅（細い表示）', { def: '4rem' }),
      c('--vj-sidebar-nav-text', '項目の文字', { def: 'var(--vj-color-text)' }),
      c('--vj-sidebar-nav-hover-bg', '項目の背景（hover）', { def: 'var(--vj-color-surface-sunken)' }),
      c('--vj-sidebar-nav-current-bg', '現在のページの背景', { def: 'var(--vj-color-surface-accent)' }),
      c('--vj-sidebar-nav-current-text', '現在のページの文字', { def: 'var(--vj-color-text-accent)' }),
      c('--vj-sidebar-nav-icon-color', 'アイコン', { def: 'var(--vj-color-text-muted)' }),
      c('--vj-sidebar-nav-ring-focus', 'フォーカスの輪郭', { def: 'var(--vj-color-ring-focus)' }),
      c('--vj-app-shell-main-bg', '本文の背景（透明なら外枠の色）', { def: 'transparent', transparent: true }),
      len('--vj-app-shell-main-padding', '本文の余白（すべての画面幅）', { opt: true, def: '1.5rem' }),
    ],
  },
  {
    title: 'カンバン',
    note: '',
    entries: [len('--vj-kanban-column-width', '列の幅', { def: '18rem' })],
  },
];

export const ALL: Entry[] = CATALOG.flatMap(g => g.entries);
