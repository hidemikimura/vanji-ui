// title: 見出しと操作（title・actions）
import { Alert, Button } from '@hidemikimura/vanji-ui';

export default () =>
  Alert(
    {
      variant: 'warning',
      title: '契約の更新期限が近づいています',
      actions: [Button({ size: 'sm' }, '手続きを始める'), Button({ size: 'sm', variant: 'ghost' }, 'あとで')],
    },
    '期限は 2026-10-31 です。更新の手続きをお願いします。',
  );
