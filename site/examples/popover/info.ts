// title: 補足の説明と、閉じた理由（onClose）
import { html, signal } from '@hidemikimura/vanji';
import { Button, Icon, Popover, Stack, type PopoverCloseReason } from '@hidemikimura/vanji-ui';
import { questionMarkCircle } from '@hidemikimura/vanji-ui/icons';

const REASONS: Record<PopoverCloseReason, string> = {
  escape: 'Esc',
  outside: '外側のクリック',
  tab: 'Tab で外へ出た',
  'close-button': '× ボタン',
  trigger: 'トリガーをもう一度押した',
  api: 'open を false にした',
};

export default () => {
  const last = signal('');
  return Stack({ direction: 'horizontal', gap: 3, align: 'center', wrap: true }, [
    Popover(
      {
        trigger: Button({ iconOnly: true, variant: 'ghost', label: '在庫数の説明' }, Icon({ icon: questionMarkCircle })),
        heading: '在庫数とは',
        placement: 'right-start',
        onClose: reason => last.set(REASONS[reason]),
      },
      html`<p style="margin: 0">倉庫にある数から、出荷待ちの数を引いたものです。<a href="#">在庫の数え方</a></p>`,
    ),
    html`<span>閉じた理由: ${last() || '—'}</span>`,
  ]);
};
