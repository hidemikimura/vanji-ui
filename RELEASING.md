# リリースの手順

## ふだんのリリース（0.2.0 より後）

1. コミットのメッセージを Conventional Commits で書いて、main に入れる（`feat:` は版の 2 番目、`fix:` は 3 番目が上がる。1.0.0 までは、`feat!:` などの破壊的な変更も 2 番目）。
   PR は「Create a merge commit」でマージする。squash や rebase ではコミットが作り直され、前の版のタグが main の履歴から外れたり、`feat:`・`fix:` ごとの記録が 1 つにまとまったりする。
2. main に push すると、Release のワークフロー（`.github/workflows/release.yml`）の release-please が「リリース PR」を作る・更新する。版と `CHANGELOG.md` を、コミットから書く。
3. リリース PR をマージすると、タグ（`vX.Y.Z`）と GitHub Release ができ、続けて npm へ公開する（試験・ビルド・`check:package` のあと、provenance 付き）。

公開のジョブだけが失敗したときは、Actions の Release を「Run workflow」で、タグ（例: `v0.3.0`）を指定して動かし直す。

## 最初の公開（0.2.0。一度だけ）

npm の Trusted Publishing は、パッケージが npm にあるときにしか設定できない。そのため、最初の版だけは手元から公開する。

1. npm にログインする（`npm login`）。
2. 公開する。`prepublishOnly` が、型・試験・ビルド・配布物の検査をしてから公開する。

   ```bash
   npm publish
   ```

3. npmjs.com のパッケージの Settings → Trusted Publisher で、GitHub Actions を選び、リポジトリ `hidemikimura/vanji-ui`、ワークフロー `release.yml` を設定する。
4. 公開したコミットに、タグと GitHub Release を作る。release-please は、ここから後のコミットで次の版を決める。

   ```bash
   git tag v0.2.0 && git push origin v0.2.0
   gh release create v0.2.0 --title v0.2.0 --notes-file CHANGELOG.md
   ```

5. リポジトリの Settings → Actions → General → Workflow permissions で、「Allow GitHub Actions to create and approve pull requests」を有効にする（release-please がリリース PR を作るため）。

## 公開の前に、手元で確かめる

```bash
npm run typecheck && npm test && npm run build && npm run check:package
npm pack --dry-run   # 入るファイルの一覧
```
