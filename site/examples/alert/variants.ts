// title: 種類（variant）
import { Alert, Stack } from '@hidemikimura/vanji-ui';

export default () =>
  Stack({ gap: 3 }, [
    Alert({}, '新しいバージョンが利用できます。'),
    Alert({ variant: 'success' }, '取り込みが終わりました。1,204 件を登録しました。'),
    Alert({ variant: 'warning' }, 'この操作は元に戻せません。'),
    Alert({ variant: 'danger' }, '保存できませんでした。入力内容を確認してください。'),
  ]);
