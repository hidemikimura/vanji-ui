// title: 見出し・操作（action）・表示時間・あとから消す
import { signal } from '@hidemikimura/vanji';
import { Button, Stack, toast, type ToastHandle } from '@hidemikimura/vanji-ui';

export default () => {
  const archived = signal(false);
  let uploading: ToastHandle | undefined;
  const archive = () => {
    archived.set(true);
    toast({
      heading: 'アーカイブしました',
      message: '注文 A-1024',
      variant: 'success',
      // 操作を付けた通知は、自動では消えない
      action: { label: '元に戻す', onClick: () => (archived.set(false), toast('元に戻しました')) },
    });
  };
  const startUpload = () => {
    uploading?.dismiss();
    uploading = toast.info('CSV を取り込んでいます…', { duration: 0, dismissible: false });
    setTimeout(() => {
      uploading?.dismiss();
      toast.success('120 件を取り込みました', { duration: 2000 });
    }, 1500);
  };
  return Stack({ direction: 'horizontal', gap: 2, wrap: true }, [
    Button({ disabled: archived, onClick: archive }, () => (archived() ? 'アーカイブ済み' : 'アーカイブ')),
    Button({ onClick: startUpload }, '取り込み（終わったら消す）'),
    Button({ variant: 'ghost', onClick: () => toast.clear() }, 'すべての通知を消す'),
  ]);
};
