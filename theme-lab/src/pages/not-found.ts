import { html } from '@hidemikimura/vanji';
import { Button, EmptyState } from '@hidemikimura/vanji-ui';

export const notFound = () => EmptyState({ heading: 'ページが見つかりません', description: 'サイドバーから画面を選んでください。', actions: Button({ href: '/' }, 'ダッシュボードへ') }, html``);
