import { computed, onCleanup } from '@hidemikimura/vanji';
import { Button } from '../components/button/button';
import { Dialog } from '../components/dialog/dialog';
import type { Content } from '../internal/props';
import { leaveMessage, type LeaveGuard } from './guard';
import { guardText } from './text';

export interface LeaveDialogProps {
  /** 離脱確認の状態（createLeaveGuard）。 */
  guard: LeaveGuard;
}

/** 保存していない変更の確認。アプリの枠組みに 1 つ置く。Esc と × は「編集を続ける」になる。 */
export function LeaveDialog({ guard }: LeaveDialogProps): Content {
  onCleanup(guard.attach());
  const open = computed(() => !!guard.request());
  const canSave = computed(() => !!guard.request()?.canSave);
  return Dialog(
    {
      open,
      alert: true,
      hideCloseButton: true,
      heading: () => guardText('heading'),
      onCloseRequest: () => {
        void guard.answer('stay');
        return false;
      },
      footer: () => [
        Button({ disabled: guard.saving, onClick: () => void guard.answer('stay') }, () => guardText('stay')),
        Button({ variant: 'danger', disabled: guard.saving, onClick: () => void guard.answer('discard') }, () => guardText('discard')),
        canSave() ? Button({ variant: 'primary', loading: guard.saving, onClick: () => void guard.answer('save') }, () => guardText('save')) : null,
      ],
    },
    () => (guard.request() ? leaveMessage(guard.request()!) : ''),
  );
}
