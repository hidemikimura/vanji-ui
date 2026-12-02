// title: 押してすぐに効く設定
import { signal } from '@hidemikimura/vanji';
import { Stack, Switch, toast } from '@hidemikimura/vanji-ui';

export default () => {
  const mail = signal(true);
  const slack = signal(false);
  // 変えたらすぐ保存し、保存したことを伝える
  const save = (label: string) => (on: boolean) => toast.success(`${label}を${on ? 'オン' : 'オフ'}にしました`);
  return Stack({ gap: 3 }, [
    Switch({ checked: mail, onChange: save('メールの通知') }, 'メールで通知を受け取る'),
    Switch({ checked: slack, onChange: save('Slack の通知') }, 'Slack で通知を受け取る'),
    Switch({ checked: true, disabled: true }, 'セキュリティの通知（変えられません）'),
  ]);
};
