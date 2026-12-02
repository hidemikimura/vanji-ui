// title: 種類（toast.info / success / warning / danger）
import { Button, Stack, toast } from '@hidemikimura/vanji-ui';

export default () =>
  Stack({ direction: 'horizontal', gap: 2, wrap: true }, [
    Button({ onClick: () => toast('新しい注文が 3 件あります') }, 'info（既定）'),
    Button({ onClick: () => toast.success('保存しました') }, 'success'),
    Button({ onClick: () => toast.warning('在庫が残り 5 個です') }, 'warning'),
    Button({ onClick: () => toast.danger('保存できませんでした。通信を確かめてください') }, 'danger（自動では消えない）'),
  ]);
