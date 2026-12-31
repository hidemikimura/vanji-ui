import { computed } from '@hidemikimura/vanji';
import { Combobox, type ComboboxOption, type ComboboxProps } from '../components/combobox/combobox';
import { read, type Content, type MaybeReactive } from '../internal/props';
import { isTimeZone, offsetOf, type Instant } from './instant';

export interface TimeZoneOptions {
  /** 出すタイムゾーン（IANA の名前）。既定は、ブラウザの知っているすべてと UTC。 */
  zones?: readonly string[];
  /** 時差を求める時点（既定は、いま）。夏時間のある地域では、予定の日時の時差を出すのに渡す。 */
  at?: Instant;
}
export interface TimeZoneSelectProps extends Omit<ComboboxProps, 'options' | 'values' | 'multiple' | 'load' | 'loadDelay' | 'loadMinLength' | 'creatable' | 'onCreate' | 'maxItems' | 'reorderable' | 'onReorder' | 'at'> {
  /** 選べるタイムゾーン（IANA の名前）。既定は、ブラウザの知っているすべてと UTC。使う地域が決まっていれば絞る。 */
  zones?: readonly string[];
  /** 時差を求める時点（既定は、作ったとき）。夏時間のある地域では、予定の日時に合わせて渡す。 */
  at?: MaybeReactive<Instant | undefined>;
}

const allZones = (): readonly string[] => [...new Set(['UTC', ...Intl.supportedValuesOf('timeZone')])];
const toOption = (zone: string, at: Instant): ComboboxOption => ({
  value: zone,
  label: isTimeZone(zone) ? `${zone}（UTC${offsetOf(at, zone)}）` : zone,
  keywords: zone.replace(/[/_]/g, ' '),
});

/** タイムゾーンの選択肢（Select や Combobox の options）。ラベルに、その時点の時差を付ける。 */
export const timeZoneOptions = ({ zones = allZones(), at = new Date().toISOString() as Instant }: TimeZoneOptions = {}): ComboboxOption[] => zones.map(zone => toOption(zone, at));

/** タイムゾーンを、名前や時差で絞り込んで選ぶ。値は IANA の名前（'Asia/Tokyo'）。 */
export function TimeZoneSelect({ zones, at, ...props }: TimeZoneSelectProps): Content {
  const opened = new Date().toISOString() as Instant;
  const known = zones ?? allZones();
  const options = computed(() => {
    const value = read(props.value);
    // 保存済みの値が一覧に無くても（古い名前など）、黙って空にしない
    return timeZoneOptions({ zones: value && !known.includes(value) ? [value, ...known] : known, at: read(at) ?? opened });
  });
  return Combobox({ ...props, options });
}
