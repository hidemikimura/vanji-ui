/**
 * click が Shift を押しながらのものかを調べる。
 * Firefox は、Enter / Space から作る click の shiftKey を必ず false にするので、直前のキーのイベントで Shift を見ておく。
 * onKey は、click を起こすキーのイベント（ボタンは keydown と keyup、チェックボックスは keyup）に付ける。
 */
export const trackShiftKey = () => {
  let pressed = false;
  return {
    /** click は、Enter では keydown の直後、Space では keyup の直後に起きる。 */
    onKey: (event: KeyboardEvent) => {
      pressed = event.shiftKey && event.key === (event.type === 'keydown' ? 'Enter' : ' ');
    },
    /** キーボードからの click は detail が 0。マウスの click は、自分の shiftKey だけを使う。 */
    ofClick: (event: MouseEvent): boolean => {
      const shift = event.shiftKey || (event.detail === 0 && pressed);
      pressed = false;
      return shift;
    },
  };
};
