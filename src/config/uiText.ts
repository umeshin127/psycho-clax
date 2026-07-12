export const UI_TEXT = {
  meta: {
    title: 'Psycho Clax | 男子フィールドラクロス戦術ボード',
    description:
      '日本の大学男子ラクロス部向けに、戦術の作成・説明・保存を行うブラウザ戦術ボードです。',
  },
  product: {
    tagline: '男子10人制フィールドラクロス 戦術ボード',
  },
  header: {
    foundationPreview: '基盤プレビュー',
    present: 'プレゼン',
    unavailable: '今後の開発フェーズで利用可能になります',
  },
  toolbar: {
    ariaLabel: '戦術ボードのツール',
    tools: {
      select: '選択',
      move: '移動',
      draw: '描画',
    },
    undo: '元に戻す',
    redo: 'やり直す',
    fullField: 'フルフィールド',
  },
  board: {
    currentPlay: '現在のプレー',
    fieldPreviewAriaLabel: '戦術フィールドのプレビュー',
    summary: (playerCount: number) => `選手${playerCount}人・フルフィールド`,
  },
  steps: {
    sequence: 'プレー進行',
    heading: 'ステップ',
    addAriaLabel: 'ステップを追加',
    duration: (durationMs: number) => `${durationMs}ミリ秒`,
  },
  foundation: {
    heading: '基盤構築フェーズ',
    description: '編集・描画・再生・保存の操作画面は、次の開発フェーズで追加します。',
  },
  defaults: {
    playTitle: '名称未設定のプレー',
    setupStepName: '初期配置',
    homePlayerName: (number: number) => `ホーム ${number}`,
    awayPlayerName: (number: number) => `アウェー ${number}`,
  },
  storageErrors: {
    read: 'ブラウザの保存領域を読み込めませんでした。',
    invalidJson: '保存されたプレーは正しいJSON形式ではありません。',
    unsupportedDocument: '保存されたプレーの形式またはスキーマに対応していません。',
    write: 'ブラウザの保存領域にプレーを保存できませんでした。',
  },
} as const;
