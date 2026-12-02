// title: HTML の色分けと行番号（language: html）
import { Field } from '@hidemikimura/vanji-ui';
import { CodeEditor } from '@hidemikimura/vanji-ui/code-editor';

export default () =>
  Field({ label: 'お知らせの HTML' }, f =>
    CodeEditor({
      ...f,
      language: 'html',
      lineNumbers: true,
      variables: [{ name: 'campaign_url', description: 'キャンペーンの URL' }],
      value: '<section class="notice">\n  <h2>年末年始の営業について</h2>\n  <p>12/29〜1/3 はお休みです。</p>\n  <a href="{{campaign_url}}">詳しく見る</a>\n</section>',
    }),
  );
