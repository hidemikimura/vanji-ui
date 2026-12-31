import type { HeldCheck } from './diagnostics';

/** 本番用の、何もしない診断（diagnostics.ts を参照）。 */
export function checkHeld(_props: object, _check: HeldCheck): void {}
/** 本番では、値をそのまま渡す。 */
export const watchValues = <T>(_check: object, _pattern: string, values: T): T => values;
export function reportDependency(_check: object, _pattern: string, _path: string): void {}
export function reportSecretFields(_fields: readonly string[]): void {}
