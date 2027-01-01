# Changelog

## 未リリース


### 修正

* AppShell: 広い画面で、サイドバーが一瞬空になることがあるのを直した。細い表示（`sidebarCollapsed`）も、最初から細く出る
* AppShell: 狭い画面でドロワーを閉じている間の、メニューの DOM の位置が変わった。これまでは閉じた `<dialog>` の中、これからは非表示のサイドバー（`#vj-app-shell-sidebar`）の中にあり、ドロワーを開いている間だけ `<dialog>` に移る。閉じたままドロワーの中のメニューを探しているテストは、先に「メニューを開く」を押す。`sidebarCollapsed` が true なら、閉じている間は `compact()` も true になる（開いている間は、これまでどおり false）
* AppShell: 狭い画面で `sidebarOpen: true` から始めると、例外が出て画面が表示されないのを直した
* AppShell: `sidebarOpen` を閉じてすぐ開き直すと、ドロワーが閉じ、ページのスクロールも止まったままになるのを直した

## [0.6.1](https://github.com/hidemikimura/vanji-ui/compare/v0.6.0...v0.6.1) (2027-01-01)


### 修正

* AppShell のサイドバーが、画面幅の判定の遅れで空にならないように ([ec5e05e](https://github.com/hidemikimura/vanji-ui/commit/ec5e05eba730cf4a475643059ae711f04491201f))
* AppShell のサイドバーが、画面幅の判定の遅れで空にならないように ([42750aa](https://github.com/hidemikimura/vanji-ui/commit/42750aab74f61dff3434cc7320c707c72658bbfb))
* Dialog / Drawer を閉じてすぐ開き直しても、閉じたりスクロールが止まったままになったりしないように ([b340b98](https://github.com/hidemikimura/vanji-ui/commit/b340b988a995e834c4127501b1e57f11dbee1645))
* Dialog / Drawer を閉じてすぐ開き直しても、開いたままになるように ([9df0377](https://github.com/hidemikimura/vanji-ui/commit/9df037766e152972775b3bb0f1aecff095a6d57b))

## [0.6.0](https://github.com/hidemikimura/vanji-ui/compare/v0.5.0...v0.6.0) (2027-01-01)


### 追加

* add variables for the PageHeader text, the AppShell main background and the Card heading weight ([dfb90fb](https://github.com/hidemikimura/vanji-ui/commit/dfb90fb23c5eb8527cb550fd8703fa333b20af6e))
* テーマを変数だけで書けるよう、PageHeader・AppShell・Card に変数を足す ([d2b8878](https://github.com/hidemikimura/vanji-ui/commit/d2b8878733e650300dcce16a97f6b501cbb62a50))


### ドキュメント

* guarantee the vj-&lt;component&gt; class on the outermost element of each component ([dfb90fb](https://github.com/hidemikimura/vanji-ui/commit/dfb90fb23c5eb8527cb550fd8703fa333b20af6e))

## [0.5.0](https://github.com/hidemikimura/vanji-ui/compare/v0.4.1...v0.5.0) (2026-12-31)


### 追加

* add sidebarScheme to AppShell ([870acdc](https://github.com/hidemikimura/vanji-ui/commit/870acdcb95cdb8c2a6631ca8dc5ea17b1ff64631))


### 修正

* show the new page when navigate is called while a page is rendering ([870acdc](https://github.com/hidemikimura/vanji-ui/commit/870acdcb95cdb8c2a6631ca8dc5ea17b1ff64631))
* the label shown by Combobox and TimeZoneSelect follows its options ([870acdc](https://github.com/hidemikimura/vanji-ui/commit/870acdcb95cdb8c2a6631ca8dc5ea17b1ff64631))

## [0.4.1](https://github.com/hidemikimura/vanji-ui/compare/v0.4.0...v0.4.1) (2026-12-31)


### 修正

* keep colors when the app's production build converts light-dark() ([0ff8bc4](https://github.com/hidemikimura/vanji-ui/commit/0ff8bc479a39e0e52746710426d0ef310be8dc2d))
* keep colors when the app's production build converts light-dark() ([0886383](https://github.com/hidemikimura/vanji-ui/commit/088638317525be0fa6c3af4cd5241729bdd4f3ab))

## [0.4.0](https://github.com/hidemikimura/vanji-ui/compare/v0.3.0...v0.4.0) (2026-12-31)


### 追加

* add dependent form checks, drafts and time zone helpers ([ce227bd](https://github.com/hidemikimura/vanji-ui/commit/ce227bd700704ca68fb52e91d17a1a806f5f9344))
* add dependent form checks, drafts and time zone helpers ([3bf0697](https://github.com/hidemikimura/vanji-ui/commit/3bf0697a450c5040f65d86c29165d8e6154c320a))


### 修正

* keep the inner ids of DateInput, ColorInput and DualListbox apart from Field ([f884db1](https://github.com/hidemikimura/vanji-ui/commit/f884db13b5526075dcbad7eb16527e9e1c0932c8))
* Shift + Enter / Space on a table works in Firefox ([8ceaa6d](https://github.com/hidemikimura/vanji-ui/commit/8ceaa6d38aa68520257a7b4e210f871d42a5bbab))

## [0.3.0](https://github.com/hidemikimura/vanji-ui/compare/v0.2.0...v0.3.0) (2026-12-31)


### 追加

* add business features and AI-driven development support ([ad0faaa](https://github.com/hidemikimura/vanji-ui/commit/ad0faaa84aa1d4907569b4f02f4d6d3d14f597e8))
* add opt-in business features for admin screens ([db1f40f](https://github.com/hidemikimura/vanji-ui/commit/db1f40fc5d19e2ab2bcc121af2b7230e043772af))
* support AI-driven development of admin screens ([d811b5e](https://github.com/hidemikimura/vanji-ui/commit/d811b5e07066be4c930bff26b24a736635cb60e0))


### 修正

* require vanji 0.2.2 ([558624e](https://github.com/hidemikimura/vanji-ui/commit/558624e3f6e4f7628297ecb4b5a44049c940ada3))


### ドキュメント

* explain how to merge pull requests for release-please ([b9b0036](https://github.com/hidemikimura/vanji-ui/commit/b9b0036ef959df73982f6b23a1d412db48403e7f))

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
