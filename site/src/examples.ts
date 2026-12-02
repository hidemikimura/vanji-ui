import { mount, type Renderable } from '@hidemikimura/vanji';

/** examples/**\/*.ts（既定の書き出しが、見本の部品） */
const modules = import.meta.glob<{ default: () => Renderable }>('../examples/**/*.ts');

/** 見本を、要素の中に描く。見つからなければ、その旨を書く */
export async function mountExample(el: HTMLElement, id: string): Promise<void> {
  const load = modules[`../examples/${id}.ts`];
  if (!load) {
    el.textContent = `見本が見つかりません: ${id}`;
    return;
  }
  try {
    const mod = await load();
    mount(mod.default, el);
  } catch (error) {
    el.textContent = `見本を表示できませんでした: ${error instanceof Error ? error.message : String(error)}`;
  }
}
