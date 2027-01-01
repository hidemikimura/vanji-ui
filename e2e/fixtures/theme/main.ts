import { html, mount } from '@hidemikimura/vanji';
import '../../../src/styles/index.css';
import { AppShell } from '../../../src/components/app-shell/app-shell';
import { Card } from '../../../src/components/card/card';
import { PageHeader } from '../../../src/components/page-header/page-header';
import { Stack } from '../../../src/components/stack/stack';

const App = () =>
  AppShell({ header: '管理画面', sidebar: 'メニュー' }, Stack({ gap: 4 }, [
    PageHeader({ heading: 'Orders 注文の一覧', description: '今月の注文です。長い説明は折り返して、行の高さが分かるようにします。'.repeat(6) }),
    Card({ header: html`<h2>見出し h2</h2><strong>見出し strong</strong> <span>補足</span>` }, html`<strong>本文の strong</strong>`),
  ]));

mount(App, document.getElementById('app')!);
