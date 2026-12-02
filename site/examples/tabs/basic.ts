// title: 基本（矢印キーで移ると同時に切り替わる）
import { html, signal } from '@hidemikimura/vanji';
import { Badge, Stack, Tabs } from '@hidemikimura/vanji-ui';

export default () => {
  const tab = signal('all');
  return Stack({ gap: 4 }, [
    Tabs({
      label: '注文の表示',
      value: tab,
      items: [
        { value: 'all', label: 'すべて', panel: html`<p>すべての注文を表示しています。</p>` },
        { value: 'open', label: '未処理', panel: html`<p>未処理の注文を表示しています。</p>` },
        { value: 'done', label: '完了（無効）', panel: html`<p>完了した注文を表示しています。</p>`, disabled: true },
        { value: 'cancel', label: 'キャンセル', panel: html`<p>キャンセルした注文を表示しています。</p>` },
      ],
    }),
    Badge({}, () => `tab = ${tab()}`),
  ]);
};
