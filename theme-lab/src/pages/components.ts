import { html, signal } from '@hidemikimura/vanji';
import {
  Alert,
  Avatar,
  AvatarGroup,
  Badge,
  Banner,
  Breadcrumb,
  Button,
  Card,
  DescriptionList,
  Dialog,
  Drawer,
  DropdownMenu,
  EmptyState,
  Field,
  Grid,
  Icon,
  Input,
  PageHeader,
  Pagination,
  Popover,
  Progress,
  Select,
  Skeleton,
  Spinner,
  Stack,
  Switch,
  Tabs,
  Tag,
  TagGroup,
  toast,
  Tooltip,
  Tree,
  type Content,
} from '@hidemikimura/vanji-ui';
import { ellipsisHorizontal, inbox, pencilSquare, trash } from '@hidemikimura/vanji-ui/icons';

const VARIANTS = ['primary', 'secondary', 'danger', 'ghost'] as const;
const section = (title: string, ...body: Content[]) => Card({ header: html`<strong>${title}</strong>` }, Stack({ gap: 4 }, body));
const row = (...items: Content[]) => Stack({ direction: 'horizontal', gap: 2, wrap: true, align: 'center' }, items);

export function componentsPage() {
  const dialogOpen = signal(false);
  const drawerOpen = signal(false);
  const tags = signal(['東京', '大阪', '在庫あり']);
  const page = signal(3);
  return html`<div class="page">
    ${PageHeader({ heading: '部品一覧', description: '状態ごとの見た目（hover・フォーカス・押した・無効・読み込み中）を、色を変えながら確かめる' })}
    ${Banner({ variant: 'warning', dismissible: true }, '12 月 10 日 2:00〜4:00 は、保守のため使えません。')}
    ${Grid({ minColumnWidth: '22rem', gap: 6 }, [
      section(
        'ボタン',
        ...(['sm', 'md', 'lg'] as const).map(size => row(...VARIANTS.map(variant => Button({ variant, size }, variant)))),
        row(Button({ variant: 'primary', disabled: true }, '無効'), Button({ disabled: true }, '無効'), Button({ variant: 'primary', loading: true }, '送信中'), Button({ loading: true }, '読み込み中')),
        row(
          Tooltip({ text: '編集' }, Button({ iconOnly: true, label: '編集', variant: 'ghost' }, Icon({ icon: pencilSquare }))),
          Tooltip({ text: '削除' }, Button({ iconOnly: true, label: '削除', variant: 'danger' }, Icon({ icon: trash }))),
          Button({ href: '#', variant: 'ghost' }, 'リンクのボタン'),
        ),
      ),
      section(
        'バッジ・アバター・タグ',
        row(...(['neutral', 'primary', 'success', 'warning', 'danger', 'info'] as const).map(v => Badge({ variant: v, dot: true }, v))),
        row(Avatar({ name: 'Hanako Sato' }), Avatar({ name: '山田 太郎', shape: 'square' }), Avatar({ name: 'Taro', size: 'lg' }), AvatarGroup({ people: [{ name: '山田' }, { name: '佐藤' }, { name: '鈴木' }, { name: '高橋' }, { name: '田中' }], max: 3, label: '担当者' })),
        TagGroup({ label: '条件' }, () => tags().map(t => Tag({ removable: true, onRemove: v => tags.update(l => l.filter(x => x !== v)) }, t))),
      ),
      section(
        'アラート',
        ...(['info', 'success', 'warning', 'danger'] as const).map(v => Alert({ variant: v, title: v, dismissible: true }, 'アラートの本文です。')),
      ),
      section(
        'ダイアログ・メニュー・通知・ポップオーバー',
        row(
          Button({ onClick: () => dialogOpen.set(true) }, 'ダイアログ'),
          Button({ onClick: () => drawerOpen.set(true) }, 'ドロワー'),
          DropdownMenu({
            trigger: Button({ iconOnly: true, label: '操作' }, Icon({ icon: ellipsisHorizontal })),
            items: [{ value: 'edit', label: '編集' }, { label: '移動', items: [{ value: 'a', label: 'アーカイブ' }, { value: 'b', label: '受信箱' }] }, { value: 'x', label: '無効の項目', disabled: true }, { separator: true }, { value: 'del', label: '削除', variant: 'danger' }],
          }),
          Popover({ trigger: Button({}, 'ポップオーバー'), heading: '表示の設定' }, Stack({ gap: 3 }, [Switch({ checked: true }, '完了を隠す'), Switch({}, '詳しく表示')])),
        ),
        row(...(['info', 'success', 'warning', 'danger'] as const).map(v => Button({ size: 'sm', onClick: () => void toast[v](`${v} の通知です`) }, `通知 ${v}`))),
      ),
      section(
        '進み具合・仮の表示・スピナー',
        Progress({ value: 64, label: '取り込み', showValue: true }),
        Progress({ label: '不確定', variant: 'warning' }),
        row(Spinner({ size: 'sm' }), Spinner({ variant: 'primary' }), Spinner({ size: 'lg', variant: 'primary' })),
        Stack({ direction: 'horizontal', gap: 3 }, [Skeleton({ variant: 'circle' }), html`<div style="flex: 1">${Skeleton({ lines: 3 })}</div>`]),
      ),
      section(
        '入力部品の状態',
        Field({ label: 'ふつう', hint: '補足の説明' }, f => Input({ ...f, placeholder: 'プレースホルダー' })),
        Field({ label: 'エラー', error: '入力に誤りがあります' }, f => Input({ ...f, value: 'abc' })),
        Field({ label: '無効' }, f => Input({ ...f, value: '変更できません', disabled: true })),
        Field({ label: '無効のセレクト' }, f => Select({ ...f, disabled: true, options: [{ value: 'a', label: '選択肢' }] })),
      ),
      section('タブ・ページ送り・パンくず', Tabs({ label: '例', items: [{ value: 'a', label: '概要', panel: html`<p class="muted">タブの中身</p>` }, { value: 'b', label: '履歴', panel: html`<p class="muted">履歴</p>` }, { value: 'c', label: '無効', panel: '', disabled: true }] }), Pagination({ page, totalPages: 12 }), Breadcrumb({ items: [{ label: 'ホーム', href: '#' }, { label: '注文', href: '#' }, { label: '#1048' }] })),
      section('木・説明リスト・空の状態', Tree({ label: 'カテゴリ', selection: 'multiple', values: ['veg'], expanded: ['food'], nodes: [{ value: 'food', label: '食品', children: [{ value: 'veg', label: '野菜' }, { value: 'fruit', label: '果物' }] }, { value: 'misc', label: 'その他' }] }), DescriptionList({ items: [{ label: '顧客', value: '山田 太郎' }, { label: '状態', value: Badge({ variant: 'success', dot: true }, '発送済み') }] }), EmptyState({ heading: '注文はまだありません', description: '最初の注文を登録しましょう。', icon: Icon({ icon: inbox, size: 'lg' }), actions: Button({ variant: 'primary' }, '注文を登録') })),
    ])}
    ${Dialog({ open: dialogOpen, heading: 'ダイアログ', footer: [Button({ onClick: () => dialogOpen.set(false) }, 'キャンセル'), Button({ variant: 'primary', onClick: () => dialogOpen.set(false) }, '保存')] }, Field({ label: '名前' }, f => Input({ ...f })))}
    ${Drawer({ open: drawerOpen, heading: 'ドロワー' }, html`<p>画面の端から出るパネルです。</p>`)}
  </div>`;
}
