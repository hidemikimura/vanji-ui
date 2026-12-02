// title: アイコンだけのボタンに補足を添える
import { Button, Icon, Stack, Tooltip } from '@hidemikimura/vanji-ui';
import { arrowDownTray, pencilSquare, trash } from '@hidemikimura/vanji-ui/icons';

export default () =>
  Stack({ direction: 'horizontal', gap: 2 }, [
    // ボタンの名前は label（aria-label）。ツールチップは補足の説明（aria-describedby）
    Tooltip({ text: '注文の内容を変えます' }, Button({ iconOnly: true, variant: 'ghost', label: '編集' }, Icon({ icon: pencilSquare }))),
    Tooltip({ text: 'CSV で書き出します' }, Button({ iconOnly: true, variant: 'ghost', label: '書き出し' }, Icon({ icon: arrowDownTray }))),
    Tooltip({ text: '削除すると元に戻せません' }, Button({ iconOnly: true, variant: 'ghost', label: '削除' }, Icon({ icon: trash }))),
  ]);
