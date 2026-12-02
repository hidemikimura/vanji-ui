/** SVG アイコンの定義。body は <svg> の中身（信頼できる固定の文字列だけを入れる）。 */
export interface IconDef {
  readonly name: string;
  readonly viewBox: string;
  readonly fill: string;
  readonly body: string;
}
