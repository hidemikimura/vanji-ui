// title: 頭文字・画像・大きさ・形
import { Avatar, Stack } from '@hidemikimura/vanji-ui';

export default () =>
  Stack({ direction: 'horizontal', gap: 3, align: 'center', wrap: true }, [
    Avatar({ name: '佐藤 花子', size: 'sm' }),
    Avatar({ name: 'Hanako Sato' }),
    Avatar({ name: '鈴木 一郎', size: 'lg' }),
    Avatar({ name: '開発部', shape: 'square' }),
    // 画像が読めないときは、頭文字に戻る
    Avatar({ name: '田中 三郎', src: 'data:image/png;base64,AAAA' }),
    // 名前もないときは、人の形のアイコン
    Avatar({}),
  ]);
