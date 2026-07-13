# Psycho Clax

男子10人制フィールドラクロス専用の、ブラウザで動作する無料戦術ボードです。日本の大学ラクロス部のコーチや選手が、ミーティングで戦術を作成・説明・保存・共有する用途を想定しています。

学習コンテンツではなく、実際の戦術作成とプレゼンに使うツールです。

## 主な機能

- フルフィールド、オフェンスハーフ、ディフェンスハーフ表示
- ホーム／アウェー各10人の選手配置と情報編集
- 選手移動、ボール保持者設定、Undo／Redo
- 移動・パス・ドッジ・シュート・ピック・図形・自由線・テキスト描画
- 複数ステップの作成、並べ替え、補間再生
- 複数プレーを管理するプレイブック
- ブラウザへの自動保存
- JSON読み込み／書き出しとPNG出力
- プレゼンモードと全画面表示

## 公開URL

GitHub Pagesを有効にすると、次の形式で公開されます。

```text
https://<GitHubユーザー名またはOrganization>.github.io/psycho-clax/
```

## ローカル開発

Node.js 22とnpmを推奨します。

```bash
npm ci
npm run dev
```

Viteの開発サーバーが表示するURLをブラウザで開いてください。

### 検証コマンド

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

本番ビルドは`dist/`へ出力されます。GitHub Pagesではリポジトリ配下の`/psycho-clax/`をベースパスとして使用します。

## 保存とバックアップ

- プレーはブラウザのlocalStorageへ自動保存されます。
- アカウントやサーバーへの保存はありません。
- ブラウザデータを削除すると端末内の保存データも失われます。
- 重要なプレーはJSONで書き出してバックアップしてください。
- JSONファイルを他の端末へ渡すことでプレーを共有できます。

## GitHub Pagesへの公開

1. GitHubリポジトリのデフォルトブランチを`main`にします。
2. Settings → Pages → Build and deployment → Sourceで「GitHub Actions」を選択します。
3. `main`へpushするとCIとPages配信ワークフローが実行されます。
4. Actionsが成功したら、Settings → Pagesに表示される公開URLを確認します。

公開前の確認事項は[docs/release-checklist.md](docs/release-checklist.md)を参照してください。

## プロジェクト構成

```text
src/config/           製品名と日本語UI文言
src/domain/           型、純粋関数、履歴、再生ロジック
src/infrastructure/   localStorage、JSON、PNGなどの境界処理
src/store/            永続データと一時UI状態のZustandストア
src/components/       React UIとKonva描画
docs/                 要件、設計、リリース資料
```

## 対象範囲

男子10人制フィールドラクロスのみを対象としています。女子ラクロス、Sixes、Box Lacrosse、ログイン、サーバー保存、リアルタイム共同編集には対応していません。
