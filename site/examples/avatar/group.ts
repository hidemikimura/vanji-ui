// title: 重ねて並べる（max を超えた分は「+N」）
import { signal } from '@hidemikimura/vanji';
import { AvatarGroup, Button, Stack } from '@hidemikimura/vanji-ui';

const MEMBERS = ['佐藤 花子', '鈴木 一郎', '高橋 次郎', '田中 三郎', '伊藤 四郎', '渡辺 五郎'];

export default () => {
  const count = signal(5);
  const people = () => MEMBERS.slice(0, count()).map(name => ({ name }));
  return Stack({ direction: 'horizontal', gap: 3, align: 'center', wrap: true }, [
    AvatarGroup({ people, max: 3, label: '担当者' }),
    Button({ size: 'sm', disabled: () => count() >= MEMBERS.length, onClick: () => count.update(n => n + 1) }, '担当者を足す'),
    Button({ size: 'sm', disabled: () => count() <= 1, onClick: () => count.update(n => n - 1) }, '担当者を外す'),
  ]);
};
