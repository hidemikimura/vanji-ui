# Changelog

## [0.2.0](https://github.com/hidemikimura/vanji-ui/tree/v0.2.0) (2026-12-02)

最初の公開版です。jimble-ui（Lit の Web Components）の部品を、vanji の関数コンポーネントで作り直しました。

### 追加

* jimble-ui のすべての部品（46 種）を、`Component(props, children)` の関数として用意する
  * 枠組み: AppShell・SidebarNav・PageHeader・Breadcrumb・Tabs・Pagination・Stepper・Stack・Grid
  * 表示: Card・Badge・Avatar・Tag・Alert・Banner・Progress・Spinner・Skeleton・EmptyState・DescriptionList・Table・Tree・Kanban・Icon
  * 入力: Button・Field・Input・Textarea・Select・Checkbox・RadioGroup・Switch・Combobox・DateInput・ColorInput・FileInput・DualListbox・CodeEditor（`/code-editor`）
  * オーバーレイ: Dialog・Drawer・DropdownMenu・Popover・Tooltip・Toast・CommandPalette
* 変わる値はシグナルか getter で渡し、書き込めるシグナルを渡すと双方向になる
* ルーター（`createRouter` / `RouterView`）。Navigation API で、`load` の中止・タイトル・フォーカス・スクロールの復元（戻る・進む・リロード）、`setQuery`、古いチャンクの自動復旧に対応
* Table の仮想スクロール、並べ替え、行の選択
* ドラッグでの並べ替え（Combobox のチップ・DualListbox・Kanban。マウスとタッチの長押し）と、キーボード・ボタンでの代わりの操作
* FileInput でのフォルダーの中身の追加、DateInput の年・月の選択、Tree のチェックの値
* Tailwind CSS v4 でビルドした CSS（`style.css`）、デザイン・トークン（`tokens.css`）、既製のテーマ（`themes/ocean.css` など 4 つ）、余白の段階（`data-vj-density`）、ライト / ダーク
* アイコン（`/icons`。Heroicons）
* 日本語が既定で、`setLocale(en)` で英語にする
* テーマを作るための見本のサイト（theme-lab。リポジトリの `theme-lab/`）

### ドキュメント

* ドキュメントサイト: <https://hidemikimura.github.io/vanji-ui/>（ガイド 7 ページ・部品 45 ページ・動く見本 139 個）
