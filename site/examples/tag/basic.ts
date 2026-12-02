// title: タグと大きさ
import { Stack, Tag, TagGroup } from '@hidemikimura/vanji-ui';

export default () =>
  Stack({ gap: 3 }, [
    TagGroup({ label: '付けたラベル' }, [Tag({}, '請求書'), Tag({}, '要確認'), Tag({}, '2026年度')]),
    TagGroup({ label: '付けたラベル（小）' }, [Tag({ size: 'sm' }, '請求書'), Tag({ size: 'sm' }, '要確認')]),
  ]);
