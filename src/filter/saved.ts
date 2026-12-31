import { batch, computed, onCleanup, signal, type ReadSignal } from '@hidemikimura/vanji';
import type { FilterData } from './model';
import type { FilterParseResult } from './parse';
import type { Filter } from './state';

export interface SavedFilter {
  id: string;
  name: string;
  /** 保存した条件データ。読み込むたびに確かめるので、型は unknown のままでよい。 */
  data: unknown;
}

/** 保存先。サーバーの API・localStorage などを、利用側でつなぐ。だれが見られるか・消せるかは、保存先が決める。 */
export interface SavedFilterStore {
  list: (options: { signal: AbortSignal }) => Promise<readonly SavedFilter[]>;
  save: (input: { name: string; data: FilterData }) => Promise<SavedFilter>;
  remove?: (id: string) => Promise<void>;
}

export type SavedFiltersError = 'load' | 'save' | 'remove';

export interface SavedFilters {
  items: ReadSignal<readonly SavedFilter[]>;
  /** 読み込み中・保存中・削除中。 */
  busy: ReadSignal<boolean>;
  error: ReadSignal<SavedFiltersError | undefined>;
  /** 選んでいる保存した条件の id。 */
  selected: ReadSignal<string>;
  /** 使えない条件があって検索しなかったときの、保存した条件の名前。 */
  broken: ReadSignal<string>;
  removable: boolean;
  reload: () => Promise<void>;
  /** 編集中の条件を確かめてから、名前を付けて保存する。条件に誤りがあれば保存せず false。 */
  save: (name: string) => Promise<boolean>;
  /** 保存した条件を読み込む。使えない条件があれば、検索には使わない。 */
  select: (id: string) => FilterParseResult | undefined;
  remove: (id: string) => Promise<boolean>;
}

/** 名前を付けて保存した条件の状態。部品の関数の中で作る（作ったときに一覧を読み込む）。 */
export function createSavedFilters(filter: Filter, store: SavedFilterStore): SavedFilters {
  const items = signal<readonly SavedFilter[]>([]);
  const running = signal(0);
  const error = signal<SavedFiltersError | undefined>(undefined);
  const picked = signal<{ id: string; applied: FilterData } | undefined>(undefined);
  const broken = signal('');
  let controller = new AbortController();
  let disposed = false;

  /** 失敗は error に残す。画面が消えたあとの結果は使わない */
  const attempt = async <R>(kind: SavedFiltersError, work: () => Promise<R>, done: (result: R) => void): Promise<boolean> => {
    batch(() => {
      running.update(n => n + 1);
      error.set(undefined);
    });
    try {
      const result = await work();
      if (disposed) return false;
      done(result);
      return true;
    } catch {
      if (!disposed) error.set(kind);
      return false;
    } finally {
      if (!disposed) running.update(n => n - 1);
    }
  };
  const reload = async () => {
    controller.abort();
    const current = new AbortController();
    controller = current;
    await attempt(
      'load',
      () => store.list({ signal: current.signal }).catch((reason: unknown) => (current.signal.aborted ? undefined : Promise.reject(reason))),
      list => {
        if (list && !current.signal.aborted) items.set(list);
      },
    );
  };
  onCleanup(() => {
    disposed = true;
    controller.abort();
  });
  void reload();

  return {
    items,
    busy: computed(() => running() > 0),
    error,
    // 検索に使う条件が変わったら、選んでいないことにする
    selected: computed(() => (picked() && filter.applied() === picked()!.applied ? picked()!.id : '')),
    broken,
    removable: !!store.remove,
    reload,
    save: async name => {
      if (!name.trim() || running.peek() || !filter.apply()) return false;
      const data = filter.applied.peek();
      return attempt(
        'save',
        () => store.save({ name: name.trim(), data }),
        saved => {
          controller.abort();
          batch(() => {
            items.update(list => [...list.filter(item => item.id !== saved.id), saved]);
            picked.set({ id: saved.id, applied: data });
            broken.set('');
          });
        },
      );
    },
    select: id => {
      const item = items.peek().find(i => i.id === id);
      if (!item) return undefined;
      const result = filter.load(item.data);
      batch(() => {
        picked.set(result.ok ? { id, applied: filter.applied.peek() } : undefined);
        broken.set(result.ok ? '' : item.name);
      });
      return result;
    },
    remove: async id =>
      store.remove && !running.peek()
        ? attempt(
            'remove',
            () => store.remove!(id),
            () => {
              controller.abort();
              items.update(list => list.filter(item => item.id !== id));
            },
          )
        : false,
  };
}
