// title: リンクの項目（href）と、文字の頭で探す
import { Button, DropdownMenu, Icon } from '@hidemikimura/vanji-ui';
import { chevronDown } from '@hidemikimura/vanji-ui/icons';

export default () =>
  DropdownMenu({
    trigger: Button({ suffix: Icon({ icon: chevronDown, size: 'sm' }) }, 'ヘルプ'),
    items: [
      // 文字の頭で探すときは text（ひらがな・ローマ字など）を使う
      { label: '使い方ガイド', text: 'tsukaikata', href: '#guide' },
      { label: 'よくある質問', text: 'yokuaru', href: '#faq' },
      { label: 'お問い合わせ', text: 'otoiawase', href: '#contact' },
      { separator: true },
      { label: 'GitHub（別のタブ）', text: 'github', href: 'https://github.com/hidemikimura/vanji-ui', target: '_blank' },
    ],
  });
