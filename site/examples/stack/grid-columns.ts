// title: Grid: 列の数を決める（columns）
import { Field, Grid, Input } from '@hidemikimura/vanji-ui';

export default () =>
  Grid({ columns: 2, gap: 4 }, [
    Field({ label: '姓' }, f => Input({ ...f, value: '山田' })),
    Field({ label: '名' }, f => Input({ ...f, value: '太郎' })),
    Field({ label: 'メールアドレス' }, f => Input({ ...f, type: 'email' })),
    Field({ label: '電話番号' }, f => Input({ ...f, type: 'tel' })),
  ]);
