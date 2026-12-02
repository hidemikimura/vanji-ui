import { html, signal } from '@hidemikimura/vanji';
import { Alert, Avatar, AvatarGroup, Badge, Button, Card, DescriptionList, DropdownMenu, EmptyState, Grid, Icon, PageHeader, Progress, Skeleton, Spinner, Stack, Stepper, Tabs, Tag, TagGroup, toast, Tooltip, Tree, type TreeNode } from '../../src/index';
import { archiveBox, ellipsisHorizontal, inbox, pencilSquare, trash } from '../../src/icons/index';

const STEPS = [
  { value: 'info', label: '基本情報', description: '名前と連絡先' },
  { value: 'plan', label: 'プラン' },
  { value: 'pay', label: '支払い' },
  { value: 'done', label: '確認' },
];

export function DisplayPage() {
  const step = signal('plan');
  const tags = signal(['東京', '大阪', '福岡', '在庫あり']);
  const progress = signal(35);
  const tree = signal<readonly TreeNode[]>([
    { value: 'food', label: '食品', children: [{ value: 'veg', label: '野菜' }, { value: 'fruit', label: '果物' }] },
    { value: 'drink', label: '飲料', lazy: true },
    { value: 'misc', label: 'その他' },
  ]);
  const checked = signal<readonly string[]>(['veg']);
  const loadDrinks = (node: TreeNode) =>
    node.lazy
      ? new Promise<void>(resolve =>
          setTimeout(() => {
            tree.update(list => list.map(n => (n.value === 'drink' ? { value: 'drink', label: '飲料', children: [{ value: 'tea', label: 'お茶' }, { value: 'coffee', label: 'コーヒー' }] } : n)));
            resolve();
          }, 700),
        )
      : undefined;
  return html`<div class="flex flex-col gap-6">
    ${PageHeader({ heading: '表示部品', description: 'ボタン・バッジ・アバター・タグ・進み具合・ステッパー・木・空の状態' })}
    ${Alert({ variant: 'warning', title: 'メンテナンスのお知らせ', dismissible: true, actions: Button({ size: 'sm' }, '詳細') }, '12 月 10 日 2:00〜4:00 は管理画面を利用できません。')}
    ${Grid({ minColumnWidth: '18rem', gap: 6 }, [
      Card({ header: html`<h2 class="font-semibold">ボタン・メニュー</h2>` }, Stack({ direction: 'horizontal', gap: 2, wrap: true, align: 'center' }, [
        Button({ variant: 'primary' }, '保存'),
        Button({}, 'キャンセル'),
        Button({ variant: 'danger' }, '削除'),
        Button({ loading: true }, '送信中'),
        Tooltip({ text: '編集する' }, Button({ iconOnly: true, label: '編集', variant: 'ghost' }, Icon({ icon: pencilSquare }))),
        DropdownMenu({
          trigger: Button({ iconOnly: true, label: '操作', variant: 'ghost' }, Icon({ icon: ellipsisHorizontal })),
          items: [
            { value: 'edit', label: '編集', prefix: Icon({ icon: pencilSquare, size: 'sm' }) },
            { label: '移動', items: [{ value: 'archive', label: 'アーカイブ', prefix: Icon({ icon: archiveBox, size: 'sm' }) }, { value: 'inbox', label: '受信箱', prefix: Icon({ icon: inbox, size: 'sm' }) }] },
            { separator: true },
            { value: 'delete', label: '削除', variant: 'danger', prefix: Icon({ icon: trash, size: 'sm' }) },
          ],
          onSelect: value => void toast(`「${value}」を選びました`),
        }),
      ])),
      Card({ header: html`<h2 class="font-semibold">バッジ・アバター・タグ</h2>` }, Stack({ gap: 3 }, [
        Stack({ direction: 'horizontal', gap: 2, wrap: true }, [Badge({}, '下書き'), Badge({ variant: 'primary' }, '新着'), Badge({ variant: 'success', dot: true }, '公開中'), Badge({ variant: 'danger' }, '停止')]),
        Stack({ direction: 'horizontal', gap: 3, align: 'center' }, [Avatar({ name: 'Hanako Sato' }), Avatar({ name: '山田 太郎', shape: 'square' }), AvatarGroup({ people: [{ name: '山田' }, { name: '佐藤' }, { name: '鈴木' }, { name: '高橋' }, { name: '田中' }], max: 3, size: 'sm', label: '担当者' })]),
        TagGroup({ label: '条件' }, () => tags().map(tag => Tag({ removable: true, onRemove: v => tags.update(l => l.filter(x => x !== v)) }, tag))),
      ])),
      Card({ header: html`<h2 class="font-semibold">進み具合・読み込み</h2>` }, Stack({ gap: 4 }, [
        Progress({ value: progress, label: '取り込み', showValue: true }),
        Progress({ label: '集計中（不確定）', variant: 'success' }),
        Stack({ direction: 'horizontal', gap: 2 }, [Button({ size: 'sm', onClick: () => progress.update(v => Math.min(100, v + 15)) }, '+15%'), Spinner({ variant: 'primary' })]),
        Stack({ direction: 'horizontal', gap: 3 }, [Skeleton({ variant: 'circle' }), html`<div class="flex-1">${Skeleton({ lines: 3 })}</div>`]),
      ])),
    ])}
    ${Card({ header: html`<h2 class="font-semibold">ステッパー</h2>` }, Stack({ gap: 4 }, [
      Stepper({ steps: STEPS, value: step, navigable: true, onChange: v => step.set(v) }),
      Stack({ direction: 'horizontal', gap: 2 }, [
        Button({ size: 'sm', onClick: () => step.set(STEPS[Math.max(0, STEPS.findIndex(s => s.value === step()) - 1)].value) }, '戻る'),
        Button({ size: 'sm', variant: 'primary', onClick: () => step.set(STEPS[Math.min(STEPS.length - 1, STEPS.findIndex(s => s.value === step()) + 1)].value) }, '次へ'),
      ]),
    ]))}
    ${Grid({ minColumnWidth: '20rem', gap: 6 }, [
      Card({ header: html`<h2 class="font-semibold">木（Tree）</h2>` }, Tree({ nodes: tree, selection: 'multiple', values: checked, expanded: ['food'], onExpand: loadDrinks, label: 'カテゴリ', guides: true })),
      Card({ header: html`<h2 class="font-semibold">詳細（DescriptionList）</h2>` }, DescriptionList({ items: [{ label: '注文番号', value: '#1024' }, { label: '顧客', value: '山田 太郎' }, { label: '状態', value: Badge({ variant: 'success', dot: true }, '発送済み') }, { label: '選んだカテゴリ', value: () => checked().join(', ') || 'なし' }] })),
    ])}
    ${Card({}, Tabs({
      label: '空の状態',
      items: [
        { value: 'empty', label: '空の一覧', panel: EmptyState({ heading: '注文はまだありません', description: '最初の注文を登録すると、ここに表示されます。', icon: Icon({ icon: inbox, size: 'lg' }), actions: Button({ variant: 'primary' }, '注文を登録') }) },
        { value: 'search', label: '検索の結果なし', panel: EmptyState({ heading: '一致する注文がありません', description: '条件を変えてお試しください。' }) },
      ],
    }))}
  </div>`;
}
