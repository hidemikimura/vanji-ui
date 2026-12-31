// title: Drawer を閉じる・別の操作へ移る前の確認
import { html, signal } from '@hidemikimura/vanji';
import { Button, Drawer, Input, Stack, toast } from '@hidemikimura/vanji-ui';
import { createForm, FormField } from '@hidemikimura/vanji-ui/form';
import { createLeaveGuard, LeaveDialog } from '@hidemikimura/vanji-ui/guard';

export default () => {
  // アプリに 1 つ。createRouter({ beforeLeave: guard.beforeLeave }) で、画面の移動にも効く
  const guard = createLeaveGuard();
  const open = signal(false);
  const tenant = signal('青葉商事');

  const form = createForm({ initial: { name: '山田 太郎' }, onSubmit: () => void toast.success('保存しました') });
  const leave = guard.register(form, { name: 'メンバーの編集' });
  const close = () => open.set(false);
  // Router を通らない操作は、confirm() の結果を待ってから行う
  const switchTenant = async () => {
    if (!(await guard.confirm())) return;
    open.set(false);
    tenant.update(t => (t === '青葉商事' ? '港北システム' : '青葉商事'));
  };

  return html`<div>
    <p>テナント: ${tenant()}</p>
    ${Button({ onClick: () => open.set(true) }, '編集する')}
    ${Drawer(
      { open, heading: 'メンバーの編集', onCloseRequest: () => leave.tryClose(close), footer: [Button({ onClick: () => leave.tryClose(close) }, '閉じる'), Button({ variant: 'primary', loading: form.saving, onClick: () => void form.submit() }, '保存する')] },
      Stack({}, [FormField({ field: form.field('name'), label: '名前' }, (f, value) => Input({ ...f, value })), Button({ onClick: () => void switchTenant() }, 'テナントを切り替える')]),
    )}
    ${LeaveDialog({ guard })}
  </div>`;
};
