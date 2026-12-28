import type { Campaign } from '../campaign/campaign';
import type { BundleSource } from '../campaign/bundle-source';
import { OverlayBundleSource } from '../campaign/overlay-bundle-source';
import type { After, Country } from './countries';
import { KyrTemplates } from './kyr-template';
import template from '../../data/generation/wild/march.kyrt' with { type: 'text' };

// An adventure's installation, what the country behind says of it, and how it is being installed.
export interface Placing { id: string; said: string; oneByOne: boolean }

// What the country behind says of an adventure is old news once the adventure is seen through, and by the way it went,
// where the country says which (countries.json's after.by). The placement marks it, by the endings each way names, in a
// small module of its own beside the adventure's, as the road in is one (28 December: the same dozen lines had been
// written in each of twenty-five adventures' folders, OR-13245). An adventure whose word goes by more than its
// endings marks it itself, and says so by importing `word` (Wet Drusilla's, by which leg of it was run: OR-13254).
export class CountryWord {
  private static readonly template = KyrTemplates.parse(template);
  static id(install: string): string { return `word${install}`; }
  // What is said of it, and of each way it may go, as the country behind exports them.
  static bound(after: After | undefined, said: string): Record<string, string> {
    if (!after) { return {}; }
    return { word: said, ...Object.fromEntries(Object.keys(after.by ?? {}).map(k => [`word_${k}`, `${said}_${k}`])) };
  }
  // What the adventure itself is given of it: all of it where it marks it itself, and else nothing.
  static async given(base: BundleSource, country: Country, said: string): Promise<Record<string, string>> {
    const path = base.resolve(`data/adventures/${country.bundle}`);
    const manifest = JSON.parse(await base.read(path)) as { imports?: string[] };
    return manifest.imports?.includes('word') ? this.bound(country.after, said) : {};
  }
  // A part of the template, filled.
  private static say(part: string, values: Record<string, string> = {}): string[] {
    return KyrTemplates.fill(KyrTemplates.met(this.template, part, values), values);
  }
  private static said(word: string, endings: readonly string[]): string[] {
    return this.say('word_said', { word, ends: endings.map(e => `reached(${e})`).join(' or ') });
  }
  // The module that marks it: each word old once one of its endings is reached, the first of them once any is.
  static kyr(id: string, country: Country, endings: readonly string[]): string {
    return [...this.say('word', { id, title: country.name }), ...endings.flatMap(ending => this.say('word_ending', { ending })),
      ...this.said('word', endings),
      ...Object.entries(country.after?.by ?? {}).flatMap(([k, way]) => this.said(`word_${k}`, way.endings ?? [])),
      ...this.say('word_end')].join('\n');
  }
  // Brought in beside the adventure as it is installed, unless it marks the word itself.
  static async install(campaign: Campaign, base: BundleSource, country: Country, at: Placing): Promise<void> {
    const { id: install, said, oneByOne } = at, id = this.id(install), within = `${install}__`;
    const endings = campaign.module.entities.filter(e => e.type === 'ending' && e.id.startsWith(within))
      .map(e => e.id.slice(within.length));
    if (!country.after || !endings.length) { return; }
    const words = this.bound(country.after, said);
    const files = { [`${id}/module.json`]: JSON.stringify({ version: 1, source: 'word.kyr', rules: ['world'],
      imports: [...Object.keys(words), ...endings] }), [`${id}/word.kyr`]: this.kyr(id, country, endings) };
    await campaign.install({ id, bundle: `${id}/module.json`, imports: words,
      filled: Object.fromEntries(endings.map(e => [e, `${within}${e}`])) },
    new OverlayBundleSource(base, files), false, oneByOne);
  }
}
