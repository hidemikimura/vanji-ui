// title: サーバー側の検索・ページ分けと、検索条件に一致する全件の選択
import { html, signal } from '@hidemikimura/vanji';
import { resource } from '@hidemikimura/vanji/app';
import { Button, Field, Pagination, Select, Table, toast } from '@hidemikimura/vanji-ui';
import { createSelection, createTableQuery, SelectionBar, type SelectionRequest, type TableRequest } from '@hidemikimura/vanji-ui/data-table';

interface Query {
  status: string;
}
const DATABASE = Array.from({ length: 57 }, (_, i) => ({ id: i + 1, name: `応募者 ${i + 1}`, status: i % 3 ? 'new' : 'hired' }));
const matching = ({ status }: Query) => DATABASE.filter(row => !status || row.status === status);

/** モックのサーバー。一括操作の対象は、送られた件数を信用せず、条件で検索し直して決める。 */
const api = {
  async list({ scope, page, pageSize }: TableRequest<Query>) {
    await new Promise(resolve => setTimeout(resolve, 200));
    const found = matching(scope);
    return { rows: found.slice((page - 1) * pageSize, page * pageSize), total: found.length };
  },
  async archive({ selection, expectedCount }: SelectionRequest<Query>) {
    const targets = selection.mode === 'all' ? matching(selection.query).filter(row => !selection.except.includes(row.id)) : DATABASE.filter(row => selection.keys.includes(row.id));
    if (targets.length !== expectedCount) throw new Error('対象の件数が変わりました');
    return targets.length;
  },
};

export default () => {
  const status = signal('');
  const query = createTableQuery<Query>({ scope: () => ({ status: status() }), pageSize: 10 });
  const list = resource(() => query.request(), request => api.list(request), { keepData: () => true });
  const rows = () => list.data()?.rows ?? [];
  const total = () => list.data()?.total ?? 0;
  const loading = () => list.status() !== 'ready';
  const selection = createSelection<Query>({ owner: () => 'tenant-1', query: () => ({ status: status() }) });
  const archive = async () => {
    try {
      toast.success(`${await api.archive(selection.request(total()))} 件を保管しました`);
      selection.clear();
    } catch (error) {
      toast.danger((error as Error).message);
    }
  };
  return html`<div>
    ${Field({ label: '状態' }, f => Select({ ...f, value: status, options: [{ value: '', label: 'すべて' }, { value: 'new', label: '未対応' }, { value: 'hired', label: '採用' }] }))}
    ${SelectionBar({ selection, total, disabled: loading }, Button({ size: 'sm', disabled: () => loading() || selection.isEmpty(total()), onClick: () => void archive() }, '保管する'))}
    ${Table({
      label: '応募者',
      columns: [{ key: 'name', header: '名前', rowHeader: true }, { key: 'status', header: '状態' }],
      rows,
      selectable: true,
      ...selection.bind(() => rows().map(row => row.id)),
      loading,
      disabled: loading,
    })}
    ${Pagination({ page: query.page, total, pageSize: 10, disabled: loading })}
  </div>`;
};
