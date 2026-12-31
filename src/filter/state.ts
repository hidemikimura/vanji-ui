import { batch, computed, signal, type ReadSignal } from '@hidemikimura/vanji';
import {
  DEFAULT_LIMITS,
  EMPTY_FILTER,
  FILTER_VERSION,
  fieldsOf,
  isGroup,
  operandOf,
  operatorsOf,
  type FilterConfig,
  type FilterData,
  type FilterField,
  type FilterGroup,
  type FilterMatch,
  type FilterNode,
  type FilterOperator,
} from './model';
import { decodeFilter, encodeFilter, parseFilter, type FilterIssueCode, type FilterParseResult } from './parse';

/** 編集中の条件。値はまだ正しいとは限らない。 */
export interface DraftCondition {
  readonly id: string;
  readonly field: string;
  readonly op: FilterOperator;
  readonly value?: unknown;
}
export interface DraftGroup {
  readonly id: string;
  readonly match: FilterMatch;
  readonly items: readonly DraftNode[];
}
export type DraftNode = DraftCondition | DraftGroup;

export interface FilterOptions extends FilterConfig {
  /** 最初の条件。確かめてから使う（decodeFilter の結果や、保存した条件をそのまま渡せる）。使えない条件があれば、検索には使わない。 */
  initial?: unknown;
}

export interface Filter {
  config: FilterConfig;
  /** 編集中の条件（FilterBuilder が表示する）。 */
  draft: ReadSignal<DraftGroup>;
  /** 検索に使う条件。apply・load・clear でだけ変わる。 */
  applied: ReadSignal<FilterData>;
  /** 編集中の条件が、検索に使っている条件と違うか。 */
  changed: ReadSignal<boolean>;
  /** 条件の数。 */
  count: ReadSignal<number>;
  /** 編集中の条件の誤り（条件の id ごと）。apply したあとにだけ画面へ出す。 */
  issueOf: (id: string) => FilterIssueCode | undefined;
  /** 誤りを出す時期になったか（apply に失敗したあと）。 */
  showIssues: ReadSignal<boolean>;
  /** 編集中の条件を確かめて、検索に使う。誤りがあれば何も変えず false。 */
  apply: () => boolean;
  /** 条件データを読み込む。ok なら検索にも使う。ok でなければ、使える条件だけを編集中にし、検索に使う条件は変えない。 */
  load: (input: unknown) => FilterParseResult;
  /** 条件をすべて消して、検索にも反映する。 */
  clear: () => void;
  /** 条件を足して、その id を返す（上限に達していれば undefined）。 */
  addCondition: (groupId?: string) => string | undefined;
  /** 条件が 1 つ入ったグループを足す。 */
  addGroup: (groupId?: string) => string | undefined;
  canAddCondition: () => boolean;
  /** 深さ depth（いちばん外側が 1）のグループの中に、グループを足せるか。 */
  canAddGroup: (depth: number) => boolean;
  /** 条件かグループを消す。空になったグループも消す。 */
  remove: (id: string) => void;
  setMatch: (groupId: string, match: FilterMatch) => void;
  setField: (id: string, field: string) => void;
  setOperator: (id: string, op: FilterOperator) => void;
  setValue: (id: string, value: unknown) => void;
}

const findGroup = (group: DraftGroup, id: string): DraftGroup | undefined =>
  group.id === id ? group : group.items.reduce<DraftGroup | undefined>((found, node) => found ?? (isGroup(node) ? findGroup(node, id) : undefined), undefined);

/** id の節を変えた新しい木。change が undefined を返せば消し、空になったグループも消す。変わらない枝は同じものを使う。 */
const editTree = (group: DraftGroup, id: string, change: (node: DraftNode) => DraftNode | undefined): DraftGroup => {
  const items = group.items.flatMap(node => {
    if (node.id === id) return change(node) ?? [];
    if (!isGroup(node)) return node;
    const next = editTree(node, id, change);
    return next.items.length ? next : [];
  });
  return items.length === group.items.length && items.every((item, i) => item === group.items[i]) ? group : { ...group, items };
};

const countConditions = (group: DraftGroup): number => group.items.reduce((n, node) => n + (isGroup(node) ? countConditions(node) : 1), 0);

/** 検索条件の状態。検索に使う条件（applied）と、編集中の条件（draft）を分けて持つ。 */
export function createFilter(options: FilterOptions): Filter {
  const config: FilterConfig = options;
  const maxConditions = options.maxConditions ?? DEFAULT_LIMITS.maxConditions;
  const maxDepth = options.maxDepth ?? DEFAULT_LIMITS.maxDepth;
  let next = 0;
  const newId = () => `n${++next}`;

  const toDraft = (group: FilterGroup): DraftGroup => ({
    id: newId(),
    match: group.match,
    items: group.items.map((node: FilterNode) => (isGroup(node) ? toDraft(node) : { id: newId(), ...node })),
  });
  const toRaw = (group: DraftGroup): object => ({
    match: group.match,
    items: group.items.map(node => (isGroup(node) ? toRaw(node) : { field: node.field, op: node.op, value: node.value })),
  });

  const initial = options.initial === undefined ? undefined : read(options.initial);
  const draft = signal<DraftGroup>(toDraft((initial ? (initial.ok ? initial.data : initial.usable) : EMPTY_FILTER).root));
  const applied = signal<FilterData>(initial?.ok ? initial.data : EMPTY_FILTER);
  const showIssues = signal(false);

  function read(input: unknown): FilterParseResult {
    return typeof input === 'string' ? decodeFilter(input, config) : parseFilter(input, config);
  }
  const parsed = computed(() => parseFilter({ version: FILTER_VERSION, root: toRaw(draft()) }, config));
  const issues = computed(() => {
    const result = parsed();
    const found = new Map<string, FilterIssueCode>();
    for (const issue of result.ok ? [] : result.issues) {
      const node = issue.path.reduce<DraftNode | undefined>((n, i) => (n && isGroup(n) ? n.items[i] : undefined), draft());
      if (node) found.set(node.id, issue.code);
    }
    return found;
  });
  const count = computed(() => countConditions(draft()));

  const edit = (id: string, change: (node: DraftNode) => DraftNode | undefined) => draft.update(root => (root.id === id ? ((change(root) as DraftGroup | undefined) ?? root) : editTree(root, id, change)));
  const editCondition = (id: string, change: (node: DraftCondition) => DraftCondition) => edit(id, node => (isGroup(node) ? node : change(node)));
  const fieldById = (id: string): FilterField | undefined => fieldsOf(config).find(f => f.id === id);
  const blank = (): DraftCondition | undefined => {
    const field = fieldsOf(config)[0];
    const op = field && operatorsOf(field)[0];
    return op ? { id: newId(), field: field.id, op } : undefined;
  };
  const add = (groupId: string | undefined, node: DraftNode | undefined) => {
    const group = findGroup(draft.peek(), groupId ?? draft.peek().id);
    if (!group || !node || count.peek() >= maxConditions) return undefined;
    edit(group.id, g => ({ ...(g as DraftGroup), items: [...(g as DraftGroup).items, node] }));
    return node.id;
  };

  return {
    config,
    draft,
    applied,
    changed: computed(() => {
      const result = parsed();
      return !result.ok || encodeFilter(result.data) !== encodeFilter(applied());
    }),
    count,
    issueOf: id => issues().get(id),
    showIssues,
    apply: () => {
      const result = parsed.peek();
      batch(() => {
        showIssues.set(!result.ok);
        if (result.ok) applied.set(result.data);
      });
      return result.ok;
    },
    load: input => {
      const result = read(input);
      batch(() => {
        draft.set(toDraft((result.ok ? result.data : result.usable).root));
        showIssues.set(false);
        if (result.ok) applied.set(result.data);
      });
      return result;
    },
    clear: () =>
      batch(() => {
        draft.set(toDraft(EMPTY_FILTER.root));
        applied.set(EMPTY_FILTER);
        showIssues.set(false);
      }),
    addCondition: groupId => add(groupId, blank()),
    addGroup: groupId => {
      const first = blank();
      return add(groupId, first && { id: newId(), match: 'any', items: [first] });
    },
    canAddCondition: () => count() < maxConditions,
    canAddGroup: depth => count() < maxConditions && depth < maxDepth,
    remove: id => edit(id, () => undefined),
    setMatch: (id, match) => edit(id, node => (isGroup(node) ? { ...node, match } : node)),
    setField: (id, fieldId) =>
      editCondition(id, node => {
        const field = fieldById(fieldId);
        return !field || field.id === node.field ? node : { id, field: field.id, op: operatorsOf(field)[0]! };
      }),
    // 値の形が同じ演算子（以上 → 以下 など）に変えたときは、入力した値を残す
    setOperator: (id, op) => editCondition(id, node => (operandOf(op) === operandOf(node.op) ? { ...node, op } : { id, field: node.field, op })),
    setValue: (id, value) => editCondition(id, node => (Object.is(node.value, value) ? node : { ...node, value })),
  };
}
