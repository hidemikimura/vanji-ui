import { html, onCleanup } from '@hidemikimura/vanji';
import type { Content } from '../internal/props';
import { MAX_COLUMN_WIDTH, MIN_COLUMN_WIDTH } from './columns';
import { tableText } from './text';

const STEP = 16;
const LARGE_STEP = 64;

interface ResizeHandleOptions {
  name: () => string;
  width: () => number;
  setWidth: (width: number) => void;
  reset: () => void;
  locked: () => boolean;
}

/** 列の幅を変えるつまみ。ドラッグ、← →（Shift で大きく）、Enter かダブルクリックで元の幅。 */
export function resizeHandle({ name, width, setWidth, reset, locked }: ResizeHandleOptions): Content {
  let stop: (() => void) | undefined;
  onCleanup(() => stop?.());

  const onPointerdown = (event: PointerEvent) => {
    if (event.button !== 0 || locked()) return;
    event.preventDefault();
    const handle = event.currentTarget as HTMLElement;
    handle.focus();
    const start = { x: event.clientX, width: width() };
    const onMove = (e: PointerEvent) => setWidth(start.width + e.clientX - start.x);
    const cancel = () => {
      setWidth(start.width);
      stop?.();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      cancel();
    };
    const end = () => stop?.();
    stop?.();
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', end);
    document.addEventListener('pointercancel', cancel);
    document.addEventListener('keydown', onKey, true);
    stop = () => {
      stop = undefined;
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', end);
      document.removeEventListener('pointercancel', cancel);
      document.removeEventListener('keydown', onKey, true);
    };
  };
  const onKeydown = (event: KeyboardEvent) => {
    const direction = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if ((!direction && event.key !== 'Enter') || locked()) return;
    event.preventDefault();
    if (direction) setWidth(width() + direction * (event.shiftKey ? LARGE_STEP : STEP));
    else reset();
  };
  return html`<span
    role="separator"
    tabindex="0"
    class="vj-column-resizer absolute inset-y-0 right-0 w-2 cursor-col-resize touch-none after:absolute after:inset-y-1 after:right-0 after:w-px after:bg-line-divider hover:after:w-0.5 hover:after:bg-focus outline-none focus-visible:after:w-0.5 focus-visible:after:bg-focus aria-disabled:cursor-not-allowed"
    aria-orientation="vertical"
    aria-label=${tableText('resize', { name: name() })}
    aria-valuenow=${String(width())}
    aria-valuemin=${String(MIN_COLUMN_WIDTH)}
    aria-valuemax=${String(MAX_COLUMN_WIDTH)}
    aria-valuetext=${tableText('resizeValue', { width: width() })}
    aria-disabled=${locked() ? 'true' : null}
    @pointerdown=${onPointerdown}
    @dblclick=${() => locked() || reset()}
    @keydown=${onKeydown}
  ></span>`;
}
