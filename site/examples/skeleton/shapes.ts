// title: 表の行の形と、四角の面
import { Grid, Skeleton, Stack } from '@hidemikimura/vanji-ui';

export default () =>
  Stack({ gap: 4 }, [
    Stack({ gap: 3 }, [Skeleton({ height: '1.5rem' }), Skeleton({ height: '1.5rem' }), Skeleton({ height: '1.5rem' })]),
    Grid({ minColumnWidth: '10rem', gap: 3 }, [Skeleton({ variant: 'rect' }), Skeleton({ variant: 'rect' }), Skeleton({ variant: 'rect' })]),
  ]);
