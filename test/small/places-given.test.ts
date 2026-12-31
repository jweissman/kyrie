import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { Glob } from 'bun';
import { PlaceFacts } from 'kyr-lang';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../../src/campaign/overlay-bundle-source';
import { Tiny } from '../support/tiny';

type Kind = Parameters<typeof PlaceFacts.holds>[0];
interface Manifest { source: string | string[]; imports?: string[]; exports?: Record<string, string> }
interface Given { file: string; bundle: string; role: string; value: string; kind: Kind | undefined }
// Every story with a place within one that it is given (`land`), and every place the data gives it for that: a story's
// own check has only the kind it guessed, and the world has another (OR-13876: Undley House, a site, in a wood that is
// a site; on s0 the life stopped there).
class PlacesGiven {
  static readonly said = /Place (\{?\w+\}?\w*) (?:"(?:[^"\\]|\\.)*"|\{!\w+\}) is (\w+)(?: within (\{?\w+\}?\w*))?/g;
  static files(glob: string): string[] { return [...new Glob(glob).scanSync('.')].sort(); }
  static text(file: string): string { return readFileSync(file, 'utf8'); }
  static places(text: string): { id: string; kind: Kind; within?: string }[] {
    return [...text.matchAll(this.said)].map(m => ({ id: m[1]!, kind: m[2] as Kind, within: m[3] }));
  }
  static own(bundle: string): ReturnType<typeof PlacesGiven.places> {
    const { source } = JSON.parse(this.text(bundle)) as Manifest;
    return [source].flat().filter(f => /\.(kyr|scene)$/.test(f))
      .flatMap(f => this.places(this.text(join(dirname(bundle), f))));
  }
  // What each story has within each place it is given.
  static readonly within = new Map(this.files('data/**/module.json').flatMap(bundle => {
    const given = new Set([(JSON.parse(this.text(bundle)) as Manifest).imports ?? []].flat());
    const held = this.own(bundle).filter(p => p.within && given.has(p.within));
    return held.length ? [[bundle, held] as const] : [];
  }));
  private static readonly generated = this.files('data/generation/**/*.kyrt').flatMap(f => this.places(this.text(f)));
  // The kinds of a template's place, by its name there. {within} is the open country, or the first town's wild.
  private static readonly named: Record<string, string[]> = { '{within}': ['{open}', '{z}', '{t}_wood'] };
  private static kinds(value: string, own: ReturnType<typeof PlacesGiven.places>): Kind[] {
    const names = this.named[value] ?? [value], here = own.length ? own : this.generated;
    return names.flatMap(n => here.filter(p => p.id === n).map(p => p.kind));
  }
  // What stagings give them (`Stage … of <story> at … { land bound to {within}. }`).
  private static staged(file: string): Given[] {
    const text = this.text(file), own = file.endsWith('.kyrt') ? [] : this.places(text);
    const stages = /^\s*Stage \S+ .* of ([\w-]+) at .*\{\s*\n((?:\s+.* bound to .*\n)+)/gm;
    return [...text.matchAll(stages)].flatMap(([, of, roles]) =>
      [...this.within.keys()].filter(b => b.endsWith(`/${of}/module.json`)).flatMap(bundle =>
        [...roles!.matchAll(/(\w+) bound to (\S+)\.(?=\s)/g)].flatMap(([, role, value]) => this.given(
          { file, bundle, role: role!, value: value! }, () => this.kinds(value!, own)))));
  }
  private static given(at: Omit<Given, 'kind'>, of: () => Kind[]): Given[] {
    if (!this.within.get(at.bundle)!.some(p => p.within === at.role)) { return []; }
    const kinds = of();
    return (kinds.length ? kinds : [undefined]).map(kind => ({ ...at, kind }));
  }
  // What a scenario, a kit or a campaign gives them. A site's land is a stretch of the open country or of a wild
  // (`x_land`), and so is what a kit's camp stands in (geography.ts's waypoint).
  private static imported(file: string): Given[] {
    const m = JSON.parse(this.text(file)) as { places?: Record<string, object>;
      modules?: { id: string; bundle?: string; imports?: Record<string, string> }[] };
    const at = (bundle: string) => normalize(join(dirname(file), bundle));
    return (m.modules ?? []).flatMap(({ bundle, imports = {} }) => !bundle || !this.within.has(at(bundle)) ? []
      : Object.entries(imports).flatMap(([role, value]) => {
        const [, of, part] = /^@?([\w-]+)(?:\.(\w+))?$/.exec(value) ?? [];
        const other = m.modules!.find(x => x.id === of)?.bundle;
        const from = other ? at(other) : `data/goings-on/${of}/module.json`;
        const kinds = () => value === '?area' || value.startsWith('@') && part === 'land' ? this.kinds('{land}', [])
          : value.startsWith('@') ? Object.keys(m.places?.[of!] ?? {}) as Kind[]
            : part ? this.exported(from, part) : [];
        return this.given({ file, bundle: at(bundle), role, value }, kinds);
      }));
  }
  private static exported(bundle: string, name: string): Kind[] {
    const { exports } = JSON.parse(this.text(bundle)) as Manifest;
    return this.own(bundle).filter(p => p.id === (exports?.[name] ?? name)).map(p => p.kind);
  }
  static all(): Given[] {
    return [...this.files('data/**/*.{kyr,kyrt}').flatMap(f => this.staged(f)),
      ...this.files('data/{scenarios,campaigns,kits}/**/*.json').flatMap(f => this.imported(f))];
  }
  static wrong(given = this.all()): string[] {
    return given.flatMap(({ file, bundle, role, value, kind }) => {
      const said = `${file} gives ${bundle} ${value} as ${role}`;
      return kind === undefined ? [`${said}, and nothing says what kind of place that is`]
        : this.within.get(bundle)!.filter(p => p.within === role && !PlaceFacts.holds(kind, p.kind))
          .map(p => `${said}, a ${kind}, and ${p.id} is a ${p.kind}`);
    });
  }
}
describe('a story with a place within one it is given', () => {
  it('may have it there, wherever the data stages it', () => {
    const given = PlacesGiven.all(), stories = new Set(given.map(g => g.bundle));
    expect(PlacesGiven.wrong(given)).toEqual([]);
    expect([...stories].filter(b => b.startsWith('data/situations'))).toEqual(expect.arrayContaining(
      ['arcology', 'bound-howe', 'growing-room', 'silent-lord', 'stately-home', 'unquiet-tower'].map(s => `data/situations/${s}/module.json`)));
    // The fault this was written for: a site, in a wood that is a site.
    const kinds = new Set(given.filter(g => g.bundle.endsWith('/stately-home/module.json')).map(g => g.kind!));
    expect([...kinds].map(k => PlaceFacts.holds(k, 'site')).sort()).toEqual([false, true]);
  });
  it('is refused as it comes in where it may not, and not when the next thing joins', async () => {
    const source = new OverlayBundleSource(NodeBundleSource.shared, {
      'data/situations/lodge/module.json': JSON.stringify({ version: 1, source: 'lodge.kyr', rules: ['core'], globals: ['party'],
        imports: ['party', 'land'], at: 'land', roles: { party: { type: 'group' }, land: { type: 'place' } } }),
      'data/situations/lodge/lodge.kyr': `Module lodge "The lodge" {
  Entity party: group "You". Place land "the land" is region. Place house "the lodge" is site within land. Goal false.
}` });
    const start = (kind: string) => Tiny.start(`Place vale "the vale" is region.
  Place wood "the wood" is ${kind} within vale. Place yard "the yard" is room within wood outdoors.
  Company party "You" of 1 at yard. Relation run(group).
  Action pump "Let the well run dry" at yard { Requires not run(actor). On success { Assert run(actor). } Result "It gives out.". }
  Stage near "the lodge" of lodge at wood when run(party) { }`, { horizon: [], base: source });
    const t = await start('wilderness');
    await t.play('Let the well run dry');
    expect(t.campaign.module.entities.some(e => e.name === 'the lodge')).toBe(true);
    expect((await start('site')).play('Let the well run dry')).rejects.toThrow(/Invalid site containment for \w*house/);
  });
});
