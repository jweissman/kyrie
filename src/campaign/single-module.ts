import type { BundleSource } from './bundle-source';
import { NodeBundleSource } from './node-bundle-source';
import { OverlayBundleSource } from './overlay-bundle-source';
import type { CreatureGenerationContext } from '../content';
import type { LandChart } from 'kyr-lang';
import type { CalendarStart } from '../time/calendar';

// A campaign of one Kyr module and nothing else, on the shared rules (Mission 21, Phase 0: the smallest world that
// runs): its manifest and its campaign file made for it, laid over the source it reads the rules from. An author plays
// a bare .kyr with `bin/kyrie play site.kyr` (and inspects it), and a spec starts one from a string
// (test/support/tiny.ts). Its ids are the module's own under `<id>__` (the id it declares, else t); its company must
// be `party`. A hand-drawn chart is the land of its place `region`; naming the canon's ids (canon) installs data/imbar.
// A world of a setting of its own (own) is never given the canon at all (BX-01).
export class SingleModule {
  static source(texts: string | readonly string[], options: { id?: string; party?: CreatureGenerationContext[];
    rules?: string[]; chart?: LandChart; base?: BundleSource; calendar?: CalendarStart; canon?: string[]; own?: boolean;
    night?: 'none'; currency?: string } = {}): { source: BundleSource; campaign: string } {
    // Several texts are one module's files (site.kyr, site-2.kyr, …), in their order.
    const files = typeof texts === 'string' ? [texts] : texts, text = files[0] ?? '';
    // Its id is the one it declares (Module yard "…" { … }), else t.
    const id = options.id ?? /^\s*(?:\/\/[^\n]*\n\s*)*Module\s+([a-z][a-z0-9_]*)/.exec(text)?.[1] ?? 't';
    const base = options.base ?? NodeBundleSource.shared;
    const kyrs = files.map(t => /^\s*(\/\/[^\n]*\n\s*)*Module\s/.test(t) ? t
      : `Module ${id} "A world of one module" {\n${t}\n}`);
    const names = kyrs.map((_, i) => i ? `site-${i + 1}.kyr` : 'site.kyr');
    // Each text under its own directory, so that two in one process are never one bundle.
    const dir = `single/${Bun.hash(kyrs.join('\u0000') + JSON.stringify(options.chart ?? '')).toString(36)}`;
    const source = new OverlayBundleSource(base, {
      ...Object.fromEntries(names.map((n, i) => [`${dir}/${n}`, kyrs[i]!])),
      [`${dir}/module.json`]: JSON.stringify({ version: 1, source: names.length > 1 ? names : 'site.kyr',
        rules: options.rules ?? ['world'],
        globals: ['party'], exports: { party: 'party' }, ...options.chart ? { chart: options.chart } : {},
        ...options.canon ? { canon: options.canon } : {} }),
      [`${dir}/single.campaign.json`]: JSON.stringify({ version: 1, name: 'A world of one module',
        ...options.calendar ? { calendar: options.calendar } : {}, ...options.own ? { canon: false } : {},
        ...options.night ? { night: options.night } : {}, ...options.currency ? { currency: options.currency } : {},
        modules: [{ id, bundle: 'module.json' }],
        party: options.party ?? [{ name: 'Ama', raceId: 'human', classId: 'warrior' }] }) });
    return { source, campaign: source.resolve(`${dir}/single.campaign.json`) };
  }
}
