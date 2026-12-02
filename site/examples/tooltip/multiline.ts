// title: 複数行（multiline）・出さない（disabled）・文字を変える
import { computed, signal } from '@hidemikimura/vanji';
import { Button, Stack, Switch, Tooltip } from '@hidemikimura/vanji-ui';

export default () => {
  const saved = signal(false);
  const hints = signal(true);
  const text = computed(() => (saved() ? '保存しました' : '下書きを保存します。\nほかの人には見えません。公開するまで、何度でも直せます'));
  return Stack({ direction: 'horizontal', gap: 4, align: 'center', wrap: true }, [
    Tooltip({ text, multiline: true, disabled: () => !hints(), delay: 0 }, Button({ onClick: () => saved.set(true) }, '下書きを保存')),
    Switch({ checked: hints }, 'ヒントを出す'),
  ]);
};
