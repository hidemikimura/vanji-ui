import { signal } from '@hidemikimura/vanji';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import * as ui from '../../src';
import { CodeEditor } from '../../src/code-editor';
import { home } from '../../src/icons/heroicons';
import { installFakeNavigation } from '../../src/test-navigation';
import { render } from '../../src/test-utils';
import { componentDoc } from './component-doc';
import { apiExports } from '../../site/plugins/api';
import { PUBLIC_CLASSES } from './public-classes';

const own = { class: 'own' };
const text = '文字';
const options = [{ value: 'a', label: 'A' }];

/** `class` の prop がない部品 */
const WITHOUT_CLASS_PROP = new Set(['CommandPalette']);

/** `class` を受け取る部品には、`class` を渡して描く */
const RENDER: Readonly<Record<string, () => ReturnType<typeof ui.Card>>> = {
  AppShell: () => ui.AppShell(own, text),
  SidebarNav: () => ui.SidebarNav({ ...own, label: text, items: [] }),
  PageHeader: () => ui.PageHeader({ ...own, heading: text }),
  Breadcrumb: () => ui.Breadcrumb({ ...own, items: [{ label: text }] }),
  Tabs: () => ui.Tabs({ ...own, label: text, items: [{ value: 'a', label: 'A', panel: text }] }),
  Pagination: () => ui.Pagination({ ...own, page: 1, total: 30, pageSize: 10 }),
  Stepper: () => ui.Stepper({ ...own, steps: [{ value: 'a', label: 'A' }], value: 'a' }),
  RouterView: () => ui.RouterView(ui.createRouter({ routes: [{ path: '/*', render: () => text }] }), own),
  Stack: () => ui.Stack(own, text),
  Grid: () => ui.Grid(own, text),
  Card: () => ui.Card(own, text),
  Badge: () => ui.Badge(own, text),
  Avatar: () => ui.Avatar({ ...own, name: text }),
  AvatarGroup: () => ui.AvatarGroup({ ...own, people: [{ name: text }] }),
  Tag: () => ui.Tag(own, text),
  TagGroup: () => ui.TagGroup(own, text),
  Alert: () => ui.Alert(own, text),
  Banner: () => ui.Banner(own, text),
  Progress: () => ui.Progress({ ...own, label: text, value: 1 }),
  Spinner: () => ui.Spinner(own),
  Skeleton: () => ui.Skeleton(own),
  EmptyState: () => ui.EmptyState({ ...own, heading: text }),
  Icon: () => ui.Icon({ ...own, icon: home }),
  Table: () => ui.Table({ ...own, label: text, columns: [], rows: [] }),
  DescriptionList: () => ui.DescriptionList({ ...own, items: [] }),
  Tree: () => ui.Tree({ ...own, label: text, nodes: [] }),
  Kanban: () => ui.Kanban({ ...own, label: text, columns: [], cards: [], renderCard: () => text }),
  Button: () => ui.Button(own, text),
  Field: () => ui.Field({ ...own, label: text }, f => ui.Input(f)),
  Input: () => ui.Input(own),
  Textarea: () => ui.Textarea(own),
  Select: () => ui.Select({ ...own, options }),
  Combobox: () => ui.Combobox({ ...own, options }),
  Checkbox: () => ui.Checkbox(own, text),
  RadioGroup: () => ui.RadioGroup({ ...own, options }),
  Switch: () => ui.Switch(own, text),
  DateInput: () => ui.DateInput(own),
  Calendar: () => ui.Calendar({ ...own, selection: () => ({}), focused: signal('2026-12-01'), onSelect: () => {} }),
  ColorInput: () => ui.ColorInput(own),
  FileInput: () => ui.FileInput(own),
  DualListbox: () => ui.DualListbox({ ...own, options }),
  CodeEditor: () => CodeEditor(own),
  Dialog: () => ui.Dialog({ ...own, open: false, heading: text }, text),
  Drawer: () => ui.Drawer({ ...own, open: false, heading: text }, text),
  Popover: () => ui.Popover({ ...own, heading: text, trigger: () => ui.Button({}, text) }, text),
  DropdownMenu: () => ui.DropdownMenu({ ...own, label: text, items: [], trigger: () => ui.Button({}, text) }),
  CommandPalette: () => ui.CommandPalette({ open: false, commands: [] }),
};

const LIST = Object.entries(PUBLIC_CLASSES).flatMap(([page, byName]) => Object.entries(byName).map(([component, className]) => ({ page, component, className })));

describe('public classes', () => {
  let uninstall: () => void;
  beforeEach(() => {
    ({ uninstall } = installFakeNavigation());
  });
  afterEach(() => uninstall());

  test('every listed component is rendered here', () => {
    expect(LIST.map(e => e.component).sort()).toEqual(Object.keys(RENDER).sort());
  });

  test.each(LIST)('$component has $className on its outermost element, together with the class prop (if it has one)', ({ component, className }) => {
    const host = render(RENDER[component]!);
    const expected = WITHOUT_CLASS_PROP.has(component) ? [className] : [className, 'own'];
    expect([...host.children].map(el => expected.filter(name => el.classList.contains(name)))).toEqual([expected]);
  });

  test('the page of a component lists its public class', () => {
    const { text: doc } = componentDoc('avatar', apiExports());
    expect(doc).toContain('## 公開クラス');
    expect(doc).toContain('`vj-avatar`');
    expect(doc).toContain('`vj-avatar-group`');
  });
});
