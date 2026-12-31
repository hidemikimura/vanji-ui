// 日本語入力（変換の途中と確定）を起こす補助。どちらの方法も、OS の IME（候補の窓・確定のキー）は通らない。
// macOS / Windows / iOS / Android の IME と Safari は、手で確かめる。
import { expect, type Locator, type Page } from '@playwright/test';

export interface Ime {
  /** 変換の途中の文字を順に入れ（毎回、欄の文字が壊れていないかも見る）、result で確定する。欄は空にしておく。 */
  compose: (field: Locator, steps: readonly string[], result: string) => Promise<void>;
}

/** Chromium: IME 用の命令（CDP）。イベントはブラウザが出すので、順も値も本物と同じ。 */
const chromiumIme = async (page: Page): Promise<Ime> => {
  const cdp = await page.context().newCDPSession(page);
  return {
    compose: async (field, steps, result) => {
      await field.focus();
      for (const text of steps) {
        await cdp.send('Input.imeSetComposition', { text, selectionStart: text.length, selectionEnd: text.length });
        await expect(field).toHaveValue(text);
      }
      await cdp.send('Input.insertText', { text: result });
      await expect(field).toHaveValue(result);
    },
  };
};

type ComposePhase = 'start' | 'update' | 'end';

/** 変換の 1 段階のイベントを、ページの中で起こす。 */
const dispatchPhase = (field: Locator, phase: ComposePhase, text: string) =>
  field.evaluate(
    (node, { phase, text }) => {
      const input = node as HTMLInputElement | HTMLTextAreaElement;
      const composition = (type: string, data: string) => input.dispatchEvent(new CompositionEvent(type, { data, bubbles: true, cancelable: type === 'compositionstart' }));
      const changed = (isComposing: boolean) => input.dispatchEvent(new InputEvent('input', { data: text, inputType: 'insertCompositionText', isComposing, bubbles: true }));
      if (phase === 'start') return void composition('compositionstart', '');
      if (phase === 'update' || input.value !== text) {
        composition('compositionupdate', text);
        input.setRangeText(text, 0, input.value.length, 'end');
        changed(true);
      }
      if (phase === 'end') {
        composition('compositionend', text);
        changed(false);
      }
    },
    { phase, text },
  );

/**
 * Chromium 以外: 変換を起こす命令がないので、同じイベントをスクリプトで起こす（isTrusted は false）。
 * 順は Firefox のもの（確定では compositionend のあとに、isComposing が false の input が来る）。
 */
const scriptedIme = (): Ime => ({
  compose: async (field, steps, result) => {
    await field.focus();
    await dispatchPhase(field, 'start', '');
    for (const text of steps) {
      await dispatchPhase(field, 'update', text);
      await expect(field).toHaveValue(text);
    }
    await dispatchPhase(field, 'end', result);
    await expect(field).toHaveValue(result);
  },
});

export const openIme = (page: Page): Promise<Ime> => (page.context().browser()?.browserType().name() === 'chromium' ? chromiumIme(page) : Promise.resolve(scriptedIme()));
