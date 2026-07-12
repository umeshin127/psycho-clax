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
    summary: (viewName: string, playerCount: number) => `${viewName}・選手${playerCount}人`,
  },
  field: {
    viewControlLabel: 'コートの表示範囲',
    views: {
      full: 'フルフィールド',
      'offense-half': 'オフェンスハーフ',
      'defense-half': 'ディフェンスハーフ',
    },
    direction: {
      full: 'ホームは左から右へ攻撃',
      'offense-half': 'オフェンス側・右方向へ攻撃',
      'defense-half': 'ディフェンス側・自陣ゴールは左側',
    },
    stageAriaLabel: (viewName: string, playerCount: number) =>
      `男子10人制フィールドラクロスコート・${viewName}・選手${playerCount}人`,
  },
  steps: {
    sequence: 'プレー進行',
    heading: 'ステップ',
    addAriaLabel: 'ステップを追加',
    duration: (durationMs: number) => `${durationMs}ミリ秒`,
  },
  inspector: {
    eyebrow: '選択中',
    heading: '選手情報',
    name: '選手名',
    number: '背番号',
    position: 'ポジション',
    giveBall: 'ボールを持たせる',
    removeBall: 'ボールを外す',
    commitHelp: 'Enterまたはフォーカス移動で確定、Escapeで取り消します。',
    errors: {
      'name-required': '選手名を入力してください。',
      'name-too-long': '選手名が長すぎます。',
      'number-invalid': '背番号は0〜99の整数で入力してください。',
      'position-required': 'ポジションを入力してください。',
      'position-too-long': 'ポジション表記が長すぎます。',
    },
  },
  persistence: {
    saved: '自動保存済み',
    loadingErrorPrefix: '保存データを復元できませんでした。',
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
