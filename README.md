# Sample Terrazzo

Figma SDS（[Simple Design System](https://www.figma.com/community/file/1380235722331273046)）のVariablesデータを[tokens-bruecke](https://github.com/tokens-bruecke/figma-plugin)プラグインでダウンロードし、TerrazzoでDTCG形式を維持しながらCSSとして出力するサンプルプロジェクトです。

## 背景

このプロジェクトは、デザインシステムのトークンをFigmaからコードベースに効率的に統合するためのワークフローを実装しています：

1. **Figma SDS** - デザインシステムのVariablesを定義
2. **tokens-bruecke** - FigmaプラグインでVariablesをJSON形式でエクスポート
3. **Terrazzo** - DTCGフォーマットでトークンを正規化し、CSS等として出力

## 機能

- 🔄 **自動トークンタイプ修正**: Figmaからダウンロードしたトークンの型不一致を自動で修正
- 🤖 **Claude Codeスラッシュコマンド**: `/fix-token-types`でエラーを分析し、修正ルールを自動追加
- 📝 **DTCG準拠出力**: Design Tokens Community Groupの仕様に従った出力
- 🎨 **CSS生成**: 正規化されたトークンからCSSカスタムプロパティを生成

## 前提条件

- Node.js (v22以上推奨)
- npm

## セットアップ

1. **リポジトリのクローン**
   ```bash
   git clone <repository-url>
   cd sample-terrazzo
   ```

2. **依存関係のインストール**
   ```bash
   npm install
   ```

3. **トークンファイルの配置**
   - tokens-brueckeプラグインでFigma SDSからトークンをダウンロード
   - ダウンロードしたファイルを`design.tokens.json`として配置

## 使用方法

### tokens-brueckeプラグインの出力設定

以下の設定でトークンをダウンロードしています：

- **Include variable scopes**: true
- **Use DTCG keys format**: true
- **Include .value string for aliases**: false（Terrazzoが対応していないためnormalizeが失敗する）
- **Include Figma metadata**: false

### 基本的なワークフロー

1. **トークンの正規化と修正**
   ```bash
   npm run normalize
   ```
   このコマンドは以下を実行します：
   - `scripts/fix-token-types.js`でトークンタイプを自動修正
   - Terrazzoでトークンを正規化
   - `tokens.json`として出力

2. **トークンの検証**
   ```bash
   npm run check
   ```

3. **CSSの生成**
   ```bash
   npm run build
   ```
   正規化されたトークンから`dist/index.css`を生成します。

### カスタムClaude Codeコマンド

このプロジェクトには、Claude Code用のカスタムスラッシュコマンドが含まれています：

**`/fix-token-types`**
- normalizeプロセスを自動実行
- エラーを検出・分析
- 修正ルールを`scripts/fix-token-types.js`に自動追加
- 修正後に再度normalizeを実行して検証

## プロジェクト構造

```
sample-terrazzo/
├── design.tokens.json          # Figmaからダウンロードした元トークンファイル
├── tokens.json                 # 正規化後のトークンファイル
├── terrazzo.config.mjs         # Terrazzoの設定ファイル
├── dist/
│   └── index.css              # 生成されたCSSファイル
├── scripts/
│   ├── fix-token-types.js     # トークンタイプ自動修正スクリプト
│   └── analyze-token-error.js # エラー分析ツール
└── .claude/
    └── commands/
        └── fix-token-types.md # Claude Code用カスタムコマンド
```

## トークンタイプ修正システム

Figmaからエクスポートしたトークンは、時として型が不一致を起こします。このプロジェクトでは、以下のシステムで自動修正を行います：

### 修正ルールの仕組み

`scripts/fix-token-types.js`内の`TYPE_FIX_RULES`配列で修正パターンを定義：

```javascript
{
  name: 'fontFamily',
  condition: (key, token) => {
    return (
      key.includes('Font Family') && 
      token.$type === 'string' && 
      token.scopes?.includes('FONT_FAMILY')
    );
  },
  targetType: 'fontFamily'
}
```

### エラー分析ツール

`scripts/analyze-token-error.js`は以下を行います：
- Terrazzoのエラーメッセージを解析
- 問題のあるトークンを特定
- 修正ルールの提案を生成

### 現在サポートされている修正

- **fontFamily**: `string`型を`fontFamily`型に変換（FONT_FAMILYスコープ）
- **typographyScale**: Typography Primitives.Scaleへの参照を`dimension`型に変換（FONT_SIZEスコープ）

## スクリプト

| コマンド | 説明 |
|----------|------|
| `npm run normalize` | トークンタイプを修正し、Terrazzoで正規化 |
| `npm run build` | CSSファイルを生成 |
| `npm run check` | トークンの検証を実行 |

## トラブルシューティング

### よくあるエラー

**`Invalid alias: expected $type: dimension, received $type: string`**
- Typography Primitives.Scaleを参照するトークンの型エラー
- `/fix-token-types`コマンドで自動修正可能

**`Invalid alias: expected $type: fontFamily, received $type: string`**
- フォントファミリートークンの型エラー
- 既に修正ルールが含まれています

### 新しい修正ルールの追加

新しい型エラーが発生した場合：

1. `/fix-token-types`コマンドを使用（推奨）
2. 手動で`scripts/fix-token-types.js`の`TYPE_FIX_RULES`配列に追加

## 参考リンク

- [Figma Simple Design System](https://www.figma.com/community/file/1380235722331273046)
- [tokens-bruecke Plugin](https://github.com/tokens-bruecke/figma-plugin)
- [Terrazzo Documentation](https://terrazzo.app/)
- [Design Tokens Community Group](https://design-tokens.github.io/community-group/)
- [Claude Code Documentation](https://docs.anthropic.com/en/docs/claude-code)

## ライセンス

このプロジェクトはサンプル用途として提供されています。
