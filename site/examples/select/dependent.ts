// title: 選択肢をシグナルで変える（連動するセレクト）
import { computed, signal } from '@hidemikimura/vanji';
import { Field, Grid, Select } from '@hidemikimura/vanji-ui';

const CITIES: Record<string, string[]> = {
  tokyo: ['千代田区', '新宿区', '渋谷区'],
  osaka: ['大阪市', '堺市', '豊中市'],
  fukuoka: ['福岡市', '北九州市', '久留米市'],
};

export default () => {
  const pref = signal('');
  const city = signal('');
  const cityOptions = computed(() => (CITIES[pref()] ?? []).map(name => ({ value: name, label: name })));
  return Grid({ minColumnWidth: '12rem', gap: 4 }, [
    Field({ label: '都道府県' }, f =>
      Select({
        ...f,
        value: pref,
        placeholder: true,
        options: [
          { value: 'tokyo', label: '東京都' },
          { value: 'osaka', label: '大阪府' },
          { value: 'fukuoka', label: '福岡県' },
        ],
        // 都道府県を変えたら、市区町村を選び直す
        onChange: () => city.set(''),
      }),
    ),
    Field({ label: '市区町村' }, f => Select({ ...f, value: city, placeholder: '先に都道府県を選んでください', options: cityOptions, disabled: () => !pref() })),
  ]);
};
