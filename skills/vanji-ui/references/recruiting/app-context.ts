// 画面どうしで共有するもの。vanji/app の provide / inject で渡す。
import { context } from '@hidemikimura/vanji/app';
import type { BrowserDraftStore } from '@hidemikimura/vanji-ui/draft';
import type { Router } from '@hidemikimura/vanji-ui';
import type { Access } from '@hidemikimura/vanji-ui/access';
import type { LeaveGuard } from '@hidemikimura/vanji-ui/guard';
import type { Action, RecruitingApi } from './api';

export interface AppContext {
  api: RecruitingApi;
  router: Router;
  guard: LeaveGuard;
  drafts: BrowserDraftStore;
  access: Access<Action>;
}
export const App = context<AppContext>('recruiting');
