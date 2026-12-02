// title: 向きをシグナルで切り替える
import { signal } from '@hidemikimura/vanji';
import { Button, Stack, Switch } from '@hidemikimura/vanji-ui';

export default () => {
  const horizontal = signal(true);
  return Stack({ gap: 4 }, [
    Switch({ checked: horizontal }, '横に並べる'),
    Stack({ direction: () => (horizontal() ? 'horizontal' : 'vertical'), gap: 2, align: 'start' }, [
      Button({}, '下書きに保存'),
      Button({}, 'プレビュー'),
      Button({ variant: 'primary' }, '公開する'),
    ]),
  ]);
};
