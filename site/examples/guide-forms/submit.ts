// title: 送信してから誤りを出すフォーム
import { computed, html, signal } from '@hidemikimura/vanji';
import { Alert, Button, Checkbox, DateInput, Field, Input, RadioGroup, Select, Stack, toast } from '@hidemikimura/vanji-ui';

const PLANS = [
  { value: 'free', label: '無料' },
  { value: 'team', label: 'チーム' },
  { value: 'enterprise', label: '企業' },
];
const ROLES = [
  { value: 'admin', label: '管理者' },
  { value: 'editor', label: '編集者' },
  { value: 'viewer', label: '閲覧のみ' },
];

export default () => {
  const name = signal('');
  const email = signal('');
  const plan = signal('');
  const role = signal('editor');
  const start = signal('');
  const agreed = signal(false);
  const submitted = signal(false);
  const saving = signal(false);

  // 誤りは computed で作る。送信を試みるまでは出さない
  const show = (message: string) => (submitted() ? message : '');
  const nameError = computed(() => show(name().trim() ? '' : '名前を入力してください'));
  const emailError = computed(() => show(/^\S+@\S+\.\S+$/.test(email()) ? '' : 'メールアドレスの形で入力してください（例: taro@example.com）'));
  const planError = computed(() => show(plan() ? '' : 'プランを選んでください'));
  const agreedError = computed(() => show(agreed() ? '' : '続けるには同意が必要です'));
  const errorCount = computed(() => [nameError(), emailError(), planError(), agreedError()].filter(Boolean).length);

  let form!: HTMLFormElement;
  const onSubmit = (event: Event) => {
    event.preventDefault();
    submitted.set(true);
    if (errorCount() > 0) {
      form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }
    saving.set(true);
    setTimeout(() => {
      saving.set(false);
      toast.success(`${name()} さんを ${role()} として登録しました`);
    }, 800);
  };
  const onReset = () => {
    for (const s of [name, email, plan, start]) s.set('');
    role.set('editor');
    agreed.set(false);
    submitted.set(false);
  };

  return html`<form novalidate ref=${(el: HTMLFormElement) => (form = el)} @submit=${onSubmit} @reset=${onReset}>
    ${Stack({ gap: 4 }, [
      () => (errorCount() > 0 ? Alert({ variant: 'danger', title: `${errorCount()} か所に誤りがあります` }, '赤く示した項目を直して、もう一度送信してください。') : null),
      Field({ label: '名前', required: true, error: nameError }, f => Input({ ...f, value: name, autocomplete: 'name' })),
      Field({ label: 'メールアドレス', required: true, error: emailError, hint: 'ログインに使います' }, f => Input({ ...f, type: 'email', value: email, autocomplete: 'email' })),
      Field({ label: 'プラン', required: true, error: planError }, f => Select({ ...f, value: plan, options: PLANS, placeholder: true })),
      Field({ label: '権限' }, f => RadioGroup({ ...f, value: role, options: ROLES, orientation: 'horizontal' })),
      Field({ label: '利用開始日', hint: '空のときは今日から' }, f => DateInput({ ...f, value: start })),
      Field({ label: '規約', error: agreedError }, f => Checkbox({ ...f, checked: agreed }, '利用規約に同意する')),
      Stack({ direction: 'horizontal', gap: 2 }, [Button({ type: 'submit', variant: 'primary', loading: saving }, '登録する'), Button({ type: 'reset' }, 'やり直す')]),
    ])}
  </form>`;
};
