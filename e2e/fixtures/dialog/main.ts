import { html, mount, signal } from '@hidemikimura/vanji';
import '../../../src/styles/index.css';
import { Dialog, type DialogCloseReason } from '../../../src/components/dialog/dialog';
import { Drawer } from '../../../src/components/drawer/drawer';

const PARTS = { Dialog, Drawer };

const create = (name: keyof typeof PARTS) => {
  const open = signal(false);
  const closed: DialogCloseReason[] = [];
  const view = html`<div>
    <button type="button" @click=${() => open.set(true)}>${name} を開く</button>
    ${PARTS[name]({ open, heading: name, onClose: reason => void closed.push(reason) }, html`<form method="dialog"><button>送信</button></form>`)}
  </div>`;
  return { open, closed, view };
};

const parts = { Dialog: create('Dialog'), Drawer: create('Drawer') };
export type DialogFixture = typeof parts;
Object.assign(window, { parts });

mount(() => html`<div>${parts.Dialog.view}${parts.Drawer.view}</div>`, document.getElementById('app')!);
