// title: 権限の取得・切り替えと、操作できない理由
import { html, signal } from '@hidemikimura/vanji';
import { resource } from '@hidemikimura/vanji/app';
import { Button, Field, Input, Select, Stack, toast } from '@hidemikimura/vanji-ui';
import { AccessButton, AccessGate, createAccess, type AccessData } from '@hidemikimura/vanji-ui/access';

type Action = 'edit' | 'remove' | 'export';
const TENANTS = [{ value: 'aoba', label: '青葉商事（編集できる）' }, { value: 'minato', label: 'みなと監査（閲覧のみ）' }];
/** モックの API。応答に、どのテナントの判定かを入れる。 */
const loadPermissions = async (tenant: string): Promise<AccessData<Action>> => {
  await new Promise(resolve => setTimeout(resolve, 800));
  const edit = tenant === 'aoba' || { deny: '閲覧のみのテナントです。編集は管理者に依頼してください' };
  return { scope: tenant, decisions: { edit, remove: tenant === 'aoba' || 'hide', export: { deny: '書き出しは、契約プランに含まれていません' } } };
};

export default () => {
  const tenant = signal('aoba');
  const permissions = resource(() => tenant(), loadPermissions);
  const access = createAccess<Action>({ scope: () => tenant(), data: () => permissions.data(), loading: () => ['loading', 'refreshing'].includes(permissions.status()) });
  const name = signal('山田 太郎');
  return Stack({}, [
    Field({ label: 'テナント' }, f => Select({ ...f, value: tenant, options: TENANTS })),
    AccessGate({ access, action: 'edit' }, gate => Input({ label: '名前', value: name, disabled: gate.disabled, describedBy: gate.describedBy })),
    html`<div style="display: flex; flex-wrap: wrap; gap: 0.5rem">
      ${AccessButton({ access, action: 'edit', variant: 'primary', onClick: () => toast.success('保存しました') }, '保存する')}
      ${AccessButton({ access, action: 'remove', variant: 'danger', onClick: () => toast.success('削除しました') }, '削除する')}
      ${AccessButton({ access, action: 'export' }, '書き出し')}
      ${Button({ onClick: permissions.refetch }, '権限を取得し直す')}
    </div>`,
  ]);
};
