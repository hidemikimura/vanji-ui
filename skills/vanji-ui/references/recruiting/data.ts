// 見本のデータと、検索できる項目。画面とモックの API の両方から読む。
import type { Instant } from '@hidemikimura/vanji-ui/datetime';
import type { FilterField } from '@hidemikimura/vanji-ui/filter';

export type Status = 'new' | 'screening' | 'interview' | 'hired' | 'rejected';

export interface Interview {
  /** 新しい行は ''（サーバーが付ける）。 */
  id: string;
  date: string;
  interviewer: string;
  score: string;
}
/** 次の面接の予定。確定した時点と、予定を決めた地域の両方を保存する。 */
export interface Meeting {
  startsAt: Instant;
  endsAt: Instant;
  /** IANA の名前（'Asia/Tokyo'）。 */
  timeZone: string;
}
export interface Applicant {
  id: string;
  name: string;
  email: string;
  /** 応募した求人の id。同じ人が、別の求人に応募することはある。 */
  job: string;
  /** 担当者の id。 */
  owner: string;
  status: Status;
  appliedAt: string;
  score: number;
  tags: readonly string[];
}
export interface ApplicantDetail extends Applicant {
  memo: string;
  interviews: readonly Interview[];
  meeting: Meeting | null;
  /** 保存のたびに増える。古い版での保存を、サーバーが断るために使う。 */
  version: number;
}
export type ApplicantInput = Pick<ApplicantDetail, 'name' | 'email' | 'job' | 'owner' | 'status' | 'score' | 'memo' | 'interviews' | 'meeting'>;

/** 業務で使う地域。相対的な日付（今月など）は、端末の設定ではなく、この地域の日付で数える。 */
export const TIME_ZONE = 'Asia/Tokyo';
/** 面接の予定で選べる地域。 */
export const MEETING_ZONES = ['Asia/Tokyo', 'Asia/Singapore', 'Europe/London', 'America/New_York'];
/** サインインしている利用者の id。本物のアプリでは、サーバーから受け取る。 */
export const ME = 'u1';

export const TENANTS = [
  { value: 'aoba', label: '青葉商事' },
  { value: 'kohoku', label: '港北システム' },
  { value: 'minato', label: 'みなと監査（閲覧のみ）' },
] as const;

export const STATUSES = [
  { value: 'new', label: '未対応' },
  { value: 'screening', label: '選考中' },
  { value: 'interview', label: '面接' },
  { value: 'hired', label: '採用' },
  { value: 'rejected', label: '不採用' },
];
export const JOBS = [
  { value: 'web', label: 'Web エンジニア' },
  { value: 'sales', label: '法人営業' },
];
export const OWNERS = [
  { value: 'u1', label: '佐藤 花子' },
  { value: 'u2', label: '鈴木 一郎' },
  { value: 'u3', label: '高橋 美咲' },
];
const TAGS = [
  { value: 'engineer', label: 'エンジニア' },
  { value: 'sales', label: '営業' },
  { value: 'referral', label: '紹介' },
];
export const labelOf = (options: readonly { value: string; label: string }[], value: string) => options.find(o => o.value === value)?.label ?? value;
export const tagLabel = (value: string) => labelOf(TAGS, value);

/** 検索できる項目。サーバーも、同じ項目・演算子だけを受け付ける。 */
export const FILTER_FIELDS: FilterField[] = [
  { id: 'name', label: '名前', type: 'text' },
  // '@me' は、サーバーが利用者の id に置き換える
  { id: 'owner', label: '担当者', type: 'select', options: [{ value: '@me', label: '自分' }, ...OWNERS] },
  { id: 'appliedAt', label: '応募日', type: 'date' },
  { id: 'status', label: 'ステータス', type: 'select', options: STATUSES },
  { id: 'score', label: '評価', type: 'number', min: 0, max: 100 },
  { id: 'tags', label: 'タグ', type: 'multiselect', options: TAGS },
];

const FAMILY = ['山田', '伊藤', '渡辺', '中村', '小林', '加藤', '吉田'];
const GIVEN = ['太郎', 'さくら', '健', '美咲', '翔', '葵'];
const DAY = 86_400_000;

/** いまから日をさかのぼって並べる（「今月」などの条件が、いつ試しても効くように）。 */
export const makeApplicants = (tenant: string, count: number): ApplicantDetail[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `${tenant}-${i + 1}`,
    name: `${FAMILY[i % FAMILY.length]} ${GIVEN[i % GIVEN.length]}`,
    email: `applicant${i + 1}@${tenant}.example.com`,
    job: JOBS[Math.floor(i / 3) % JOBS.length]!.value,
    owner: OWNERS[i % OWNERS.length]!.value,
    status: STATUSES[i % STATUSES.length]!.value as Status,
    appliedAt: new Date(Date.now() - i * DAY).toISOString().slice(0, 10),
    score: (i * 37) % 101,
    tags: TAGS.filter((_, n) => (i >> n) % 2 === 1).map(t => t.value),
    memo: '',
    interviews: i % 4 === 0 ? [{ id: `${tenant}-${i + 1}-a`, date: '2026-04-01', interviewer: '佐藤', score: '70' }, { id: `${tenant}-${i + 1}-b`, date: '2026-04-08', interviewer: '鈴木', score: '80' }] : [],
    meeting: i % 4 === 0 ? { startsAt: '2026-07-01T01:00:00.000Z', endsAt: '2026-07-01T02:00:00.000Z', timeZone: TIME_ZONE } : null,
    version: 1,
  }));
