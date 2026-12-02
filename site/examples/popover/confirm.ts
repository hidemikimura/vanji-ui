// title: その場での確認（安全な側のボタンを先に置く）
import { html } from '@hidemikimura/vanji';
import { Button, Popover, Stack, toast } from '@hidemikimura/vanji-ui';

export default () =>
  Popover(
    { trigger: Button({}, 'アーカイブ'), label: 'アーカイブの確認' },
    Stack({ gap: 3 }, [
      html`<p style="margin: 0">注文 A-1024 をアーカイブしますか？ 一覧には出なくなりますが、あとで戻せます。</p>`,
      // 開くと、最初のボタン（安全な側）にフォーカスが移る。どちらを押しても閉じて、トリガーへ戻る
      Stack({ direction: 'horizontal', gap: 2, justify: 'end' }, [
        html`<span data-popover-close>${Button({ size: 'sm' }, 'やめる')}</span>`,
        html`<span data-popover-close>${Button({ size: 'sm', variant: 'primary', onClick: () => toast.success('注文 A-1024 をアーカイブしました') }, 'アーカイブする')}</span>`,
      ]),
    ]),
  );
