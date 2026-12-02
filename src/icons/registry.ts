import { signal } from '@hidemikimura/vanji';
import type { IconDef } from './types';

const registry = signal<ReadonlyMap<string, IconDef>>(new Map());

/**
 * 名前で使うアイコンを登録する。`Icon({ name: 'home' })` の前に呼ぶ。
 * 例: `import { home, users } from '@hidemikimura/vanji-ui/icons'; registerIcons([home, users]);`
 */
export function registerIcons(icons: readonly IconDef[] | Readonly<Record<string, IconDef>>): void {
  const list = Array.isArray(icons) ? icons : Object.values(icons);
  registry.update(current => {
    const next = new Map(current);
    for (const icon of list) next.set(icon.name, icon);
    return next;
  });
}

/** 登録済みのアイコンを名前で引く（シグナルを読むので、穴の中ではあとからの登録にも追従する）。 */
export const lookupIcon = (name: string): IconDef | undefined => registry().get(name);

/** 登録済みのアイコンの名前の一覧。 */
export const iconNames = (): string[] => [...registry().keys()];
