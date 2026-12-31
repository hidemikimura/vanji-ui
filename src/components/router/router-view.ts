import { computed, html, signal } from '@hidemikimura/vanji';
import { t } from '../../internal/i18n';
import { cx } from '../../internal/props';
import type { Router } from './router';

export interface RouterViewProps {
  /** 外側の要素に足すクラス。 */
  class?: string;
}

/** いまのページを表示する。遷移のたびにページのタイトルを読み上げ、フォーカスをページの見出し（なければ先頭）へ移す。 */
export function RouterView(router: Router, props: RouterViewProps = {}) {
  let outlet!: HTMLElement;
  let first = true;
  const announcement = signal('');
  // 検索文字列だけの変化（setQuery）では、表示する関数が同じなのでページを作り直さない
  const page = computed(() => router.current()?.view);
  const view = () => {
    const render = page();
    if (!render) return null;
    // 最初の表示ではフォーカスを動かさない
    if (!first) {
      queueMicrotask(() => {
        announcement.set(document.title);
        const heading = outlet.querySelector<HTMLElement>('h1, [role="heading"][aria-level="1"]');
        if (heading && !heading.hasAttribute('tabindex')) heading.tabIndex = -1;
        (heading ?? outlet).focus({ preventScroll: true });
      });
    }
    first = false;
    return render();
  };
  return html`<div class=${cx('vj-router-view', props.class)}>
    <div tabindex="-1" class="outline-none [&_h1]:outline-none" aria-busy=${router.busy() ? 'true' : null} ref=${(el: HTMLElement) => (outlet = el)}>${view()}</div>
    <span class="sr-only" role="status" aria-live="polite">${announcement()}</span>
    ${router.busy() ? html`<div class="fixed inset-x-0 top-0 z-(--vj-z-drawer) h-0.5 overflow-hidden"><div class="h-full w-2/5 bg-primary-600 motion-safe:animate-[vj-indeterminate_1.4s_ease-in-out_infinite]"></div><span class="sr-only">${t('common.loading')}</span></div>` : null}
  </div>`;
}
