/** マウス・ペンは、この距離（px）動いたらドラッグを始める（ただのクリックと区別する）。 */
const MOUSE_THRESHOLD = 4;
/** タッチは長押しで始める（スクロールと区別する）。 */
export const LONG_PRESS_MS = 400;
/** 長押しの間にこれ以上動いたら、スクロールとみなしてやめる。 */
const TOUCH_SLOP = 8;

export interface PointerDragCallbacks {
  /** ドラッグが始まったとき（マウスは少し動いたあと、タッチは長押しのあと）。 */
  onStart: () => void;
  /** ポインターが動くたび（画面の座標）。 */
  onMove: (x: number, y: number) => void;
  /** 離したとき。 */
  onDrop: (x: number, y: number) => void;
  /** Esc・取り消し（pointercancel）のとき。 */
  onCancel: () => void;
}

/** ドラッグ中の見た目（掴んだ要素の写しをポインターに付いて動かす）。 */
const createGhost = (source: HTMLElement, x: number, y: number) => {
  const rect = source.getBoundingClientRect();
  const ghost = source.cloneNode(true) as HTMLElement;
  ghost.removeAttribute('id');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.classList.add('vj-drag-ghost');
  Object.assign(ghost.style, {
    position: 'fixed',
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    margin: '0',
    pointerEvents: 'none',
    zIndex: '2147483647',
    opacity: '0.9',
    boxShadow: 'var(--vj-shadow-overlay)',
    transform: 'rotate(1deg)',
  });
  document.body.append(ghost);
  const offset = { x: x - rect.left, y: y - rect.top };
  return {
    move: (px: number, py: number) => Object.assign(ghost.style, { left: `${px - offset.x}px`, top: `${py - offset.y}px` }),
    remove: () => ghost.remove(),
  };
};

/**
 * pointerdown から、マウス・ペン・タッチ（長押し）のドラッグを扱う。ボタンなど操作する要素の上で押したときは始めない。
 * ドラッグのあとのクリックは打ち消す（ドロップした場所のボタンが押されないように）。
 */
export function startPointerDrag(event: PointerEvent, source: HTMLElement, callbacks: PointerDragCallbacks): void {
  if (event.button !== 0 || (event.target as Element).closest?.('button, a, input, select, textarea')) return;
  const touch = event.pointerType === 'touch';
  const start = { x: event.clientX, y: event.clientY };
  let active = false;
  let ghost: ReturnType<typeof createGhost> | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let last = start;

  const preventScroll = (e: TouchEvent) => active && e.preventDefault();
  // 長押しで出るメニュー（コピーなど）を出さない
  const preventMenu = (e: Event) => e.preventDefault();
  const activate = () => {
    active = true;
    ghost = createGhost(source, last.x, last.y);
    document.addEventListener('touchmove', preventScroll, { passive: false });
    callbacks.onStart();
  };
  const cleanup = () => {
    clearTimeout(timer);
    ghost?.remove();
    document.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerup', onUp);
    document.removeEventListener('pointercancel', onCancel);
    document.removeEventListener('keydown', onKeydown, true);
    document.removeEventListener('touchmove', preventScroll);
    document.removeEventListener('contextmenu', preventMenu);
  };
  const onMove = (e: PointerEvent) => {
    last = { x: e.clientX, y: e.clientY };
    const distance = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    if (!active) {
      if (touch) {
        if (distance > TOUCH_SLOP) cleanup();
        return;
      }
      if (distance < MOUSE_THRESHOLD) return;
      activate();
    }
    e.preventDefault();
    ghost?.move(e.clientX, e.clientY);
    callbacks.onMove(e.clientX, e.clientY);
  };
  const onUp = (e: PointerEvent) => {
    const wasActive = active;
    cleanup();
    if (!wasActive) return;
    // ドロップした場所で click が起きても、何も押されないようにする
    window.addEventListener('click', swallow, { capture: true, once: true });
    setTimeout(() => window.removeEventListener('click', swallow, true));
    callbacks.onDrop(e.clientX, e.clientY);
  };
  const onCancel = () => {
    const wasActive = active;
    cleanup();
    if (wasActive) callbacks.onCancel();
  };
  const onKeydown = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || !active) return;
    e.preventDefault();
    e.stopPropagation();
    onCancel();
  };
  const swallow = (e: Event) => {
    e.preventDefault();
    e.stopPropagation();
  };

  document.addEventListener('pointermove', onMove);
  document.addEventListener('pointerup', onUp);
  document.addEventListener('pointercancel', onCancel);
  document.addEventListener('keydown', onKeydown, true);
  if (touch) {
    document.addEventListener('contextmenu', preventMenu);
    timer = setTimeout(activate, LONG_PRESS_MS);
  }
}

/**
 * 並んだ要素のうち、座標がどの位置に入るか（要素の中央より前なら、その要素の前）。
 * wrap は折り返して並ぶ横の並び（チップなど）: 上の行にあるか、同じ行で中央より左なら前。
 */
export function insertionIndex(items: readonly Element[], x: number, y: number, axis: 'vertical' | 'horizontal' | 'wrap'): number {
  for (const [i, el] of items.entries()) {
    const rect = el.getBoundingClientRect();
    const left = x < rect.left + rect.width / 2;
    const before =
      axis === 'vertical' ? y < rect.top + rect.height / 2 : axis === 'horizontal' ? left : y < rect.top || (y <= rect.bottom && left);
    if (before) return i;
  }
  return items.length;
}

/** 掴んだ要素を、並びの中の index（掴む前の並びでの挿入位置）へ動かしたときの、新しい位置。 */
export const targetIndex = (from: number, insertAt: number): number => (from < insertAt ? insertAt - 1 : insertAt);
