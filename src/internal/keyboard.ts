/** IME が処理したキーの keyCode。 */
const IME_KEY_CODE = 229;

/**
 * IME の変換中（確定の Enter を含む）のキーかどうか。
 * Safari は compositionend のあとに確定の Enter の keydown を出し、isComposing が false になるので、keyCode も見る。
 */
export const isImeKey = (event: KeyboardEvent): boolean => event.isComposing || event.keyCode === IME_KEY_CODE;
