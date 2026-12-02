import { computed, html, signal } from '@hidemikimura/vanji';
import { Button, Card, Checkbox, ColorInput, Combobox, DateInput, DualListbox, Field, FileInput, Grid, Input, PageHeader, RadioGroup, Select, Stack, Switch, Textarea, toast } from '../../src/index';

const PREFS = [
  { value: 'hokkaido', label: '北海道', keywords: 'ほっかいどう', group: '北海道・東北' },
  { value: 'aomori', label: '青森', keywords: 'あおもり', group: '北海道・東北' },
  { value: 'tokyo', label: '東京', keywords: 'とうきょう tokyo', group: '関東' },
  { value: 'kanagawa', label: '神奈川', keywords: 'かながわ', group: '関東' },
  { value: 'chiba', label: '千葉', keywords: 'ちば', group: '関東' },
  { value: 'osaka', label: '大阪', keywords: 'おおさか', group: '関西' },
  { value: 'kyoto', label: '京都', keywords: 'きょうと', group: '関西' },
  { value: 'fukuoka', label: '福岡', keywords: 'ふくおか', group: '九州' },
];

export function InputsPage() {
  const name = signal('');
  const email = signal('');
  const role = signal('');
  const plan = signal<string | undefined>('standard');
  const notes = signal('');
  const agree = signal(false);
  const notify = signal(true);
  const submitted = signal(false);
  const pref = signal('');
  const prefs = signal<readonly string[]>(['tokyo', 'osaka']);
  const start = signal('');
  const period = signal('');
  const meeting = signal('');
  const color = signal('#4f46e5');
  const members = signal<readonly string[]>(['osaka']);
  const nameError = computed(() => (submitted() && !name().trim() ? '名前を入力してください' : ''));
  const emailError = computed(() => (submitted() && !/^\S+@\S+\.\S+$/.test(email()) ? 'メールアドレスの形式で入力してください' : ''));
  const fakeUpload = (_file: File, ctx: { signal: AbortSignal; onProgress: (p: number) => void }) =>
    new Promise<string>((resolve, reject) => {
      let percent = 0;
      const timer = setInterval(() => {
        percent += 20;
        ctx.onProgress(percent);
        if (percent >= 100) (clearInterval(timer), Math.random() < 0.2 ? reject(new Error('fail')) : resolve(`file-${Date.now()}`));
      }, 250);
      ctx.signal.addEventListener('abort', () => clearInterval(timer));
    });
  const submit = (event: Event) => {
    event.preventDefault();
    submitted.set(true);
    if (nameError() || emailError()) return void toast.warning('入力内容を確認してください');
    toast.success('ユーザーを招待しました', { heading: name() });
  };
  return html`<div class="flex flex-col gap-6">
    ${PageHeader({ heading: '入力部品', description: 'フォーム・日付・候補・色・ファイル・左右の選択' })}
    ${Card(
      { header: html`<h2 class="font-semibold">ユーザー招待</h2>` },
      html`<form @submit=${submit} novalidate>${Stack({ gap: 4 }, [
        Grid({ minColumnWidth: '14rem' }, [
          Field({ label: '名前', required: true, error: nameError }, f => Input({ ...f, value: name, autocomplete: 'name' })),
          Field({ label: 'メールアドレス', required: true, error: emailError, hint: '招待メールが届きます' }, f => Input({ ...f, type: 'email', value: email })),
        ]),
        Field({ label: '役割' }, f => Select({ ...f, value: role, placeholder: true, options: [{ value: 'admin', label: '管理者' }, { value: 'editor', label: '編集者' }, { value: 'viewer', label: '閲覧者' }] })),
        Field({ label: 'プラン' }, f => RadioGroup({ ...f, value: plan, orientation: 'horizontal', options: [{ value: 'free', label: '無料' }, { value: 'standard', label: 'スタンダード', description: '月 1,000 円' }, { value: 'pro', label: 'プロ', description: '月 3,000 円' }] })),
        Field({ label: 'メモ' }, f => Textarea({ ...f, value: notes, autosize: true, placeholder: '任意' })),
        Switch({ checked: notify }, '招待の結果をメールで受け取る'),
        Checkbox({ checked: agree }, '利用規約に同意する'),
        html`<div class="flex justify-end gap-2">${Button({ type: 'submit', variant: 'primary', disabled: () => !agree() }, '招待する')}</div>`,
      ])}</form>`,
    )}
    ${Grid({ minColumnWidth: '20rem', gap: 6 }, [
      Card({ header: html`<h2 class="font-semibold">候補から選ぶ（Combobox）</h2>` }, Stack({ gap: 4 }, [
        Field({ label: '都道府県', hint: 'ひらがな・ローマ字でも探せます' }, f => Combobox({ ...f, value: pref, options: PREFS, clearable: true, placeholder: '選択または入力' })),
        Field({ label: '配送先（複数・最大 3。チップはドラッグか Alt + ← → で並べ替え）' }, f => Combobox({ ...f, values: prefs, options: PREFS, multiple: true, maxItems: 3, creatable: true, reorderable: true })),
      ])),
      Card({ header: html`<h2 class="font-semibold">日付（DateInput）</h2>` }, Stack({ gap: 4 }, [
        Field({ label: '開始日', hint: '2026/9/29・20260929・2026年9月29日 でも入力できます' }, f => DateInput({ ...f, value: start })),
        Field({ label: '期間' }, f => DateInput({ ...f, value: period, range: true, months: 2 })),
        Field({ label: '打ち合わせ' }, f => DateInput({ ...f, value: meeting, time: true, minuteStep: 15 })),
      ])),
      Card({ header: html`<h2 class="font-semibold">色・ファイル</h2>` }, Stack({ gap: 4 }, [
        Field({ label: 'テーマ色' }, f => ColorInput({ ...f, value: color })),
        Field({ label: '添付（アップロードの模擬。2 割は失敗します）' }, f => FileInput({ ...f, multiple: true, maxFiles: 5, maxSize: 5 * 1024 * 1024, accept: '.pdf,image/*', preview: true, upload: fakeUpload })),
      ])),
    ])}
    ${Card({ header: html`<h2 class="font-semibold">担当地域（DualListbox）</h2>` }, DualListbox({ options: PREFS, values: members, moveAll: true, reorderable: true, label: '担当地域' }))}
  </div>`;
}
