// title: 割合を示す・終わりの分からない処理（不確定）
import { Progress, Stack } from '@hidemikimura/vanji-ui';

export default () =>
  Stack({ gap: 5 }, [
    Progress({ label: 'CSV の取り込み', value: 45, showValue: true }),
    Progress({ label: '設定の完了', value: 3, max: 5, showValue: true, variant: 'success' }),
    Progress({ label: '集計を準備しています' }),
    Progress({ label: 'データの移行（細い棒）', value: 70, size: 'sm' }),
  ]);
