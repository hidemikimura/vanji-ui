// title: 前後の飾り（prefix・suffix）
import { Field, Grid, Icon, Input } from '@hidemikimura/vanji-ui';
import { envelope, magnifyingGlass } from '@hidemikimura/vanji-ui/icons';

export default () =>
  Grid({ minColumnWidth: '14rem', gap: 4 }, [
    Field({ label: '単価' }, f => Input({ ...f, type: 'number', min: 0, prefix: '¥', suffix: '円（税込）' })),
    Field({ label: '重さ' }, f => Input({ ...f, type: 'number', min: 0, step: 0.1, suffix: 'kg' })),
    Field({ label: '通知先' }, f => Input({ ...f, type: 'email', prefix: Icon({ icon: envelope, size: 'sm' }) })),
    Input({ type: 'search', label: '注文を検索', placeholder: '注文番号・顧客名', prefix: Icon({ icon: magnifyingGlass, size: 'sm' }) }),
  ]);
