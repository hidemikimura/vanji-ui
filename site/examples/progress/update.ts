// title: 処理に合わせて更新する（シグナル）
import { onCleanup, signal } from '@hidemikimura/vanji';
import { Button, Progress, Stack, toast } from '@hidemikimura/vanji-ui';

const STEP = 10;
const INTERVAL_MS = 300;

export default () => {
  const value = signal(0);
  const running = signal(false);
  let timer: ReturnType<typeof setInterval> | undefined;
  const stop = () => {
    clearInterval(timer);
    running.set(false);
  };
  const start = () => {
    value.set(0);
    running.set(true);
    timer = setInterval(() => {
      value.update(v => Math.min(100, v + STEP));
      if (value() < 100) return;
      stop();
      toast.success('一括の更新が終わりました');
    }, INTERVAL_MS);
  };
  onCleanup(stop);
  return Stack({ gap: 3 }, [
    Progress({ label: '一括の更新', value, showValue: true }),
    Stack({ direction: 'horizontal', gap: 2 }, [Button({ variant: 'primary', loading: running, onClick: start }, '始める')]),
  ]);
};
