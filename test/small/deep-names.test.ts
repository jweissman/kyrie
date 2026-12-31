import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { DeepPurposes } from '../../src/world/deep/deep-purposes';
import { WoodsCounsel } from '../../src/world/deep/woods-counsel';
import { RegionLand } from '../../src/world/region-land';

// Whoever a deep site's dead are heard to quote is no near-namesake of the golden route's people (cold play 4,
// CL-47's 14): the barrow's notebook said "A bar under the weight would free it, Brann says" to a player who had Bran's
// tally-stick in hand, and read it as Bran.
const read = (dir: string) => readdirSync(dir, { recursive: true }).map(String).filter(f => f.endsWith('.kyr'))
  .map(f => readFileSync(`${dir}/${f}`, 'utf8')).join('\n');
// The golden route's lives (the drove, the pans, the weir) and Iscoed's goings-on.
const route = ['data/origins/drove', 'data/origins/pans', 'data/origins/weir', 'data/goings-on/iscoed-drove',
  'data/goings-on/iscoed-gate', 'data/goings-on/iscoed-pans'].map(read).join('\n');
const cast = [...route.matchAll(/Person \w+ "([A-Z][a-z]+)/g)].map(m => m[1]!).filter(n => n !== 'Reeve');
describe('the names a deep site\'s dead quote', () => {
  it('are none the golden route\'s people could be taken for', () => {
    expect(cast).toContain('Bran');
    const quoted = readdirSync('data/generation/deep').filter(f => f.endsWith('.json'))
      .flatMap(f => [...readFileSync(`data/generation/deep/${f}`, 'utf8').matchAll(/\b([A-Z][a-z]+) says\b/g)].map(m => m[1]!));
    expect(quoted.length).toBeGreaterThan(0);
    expect(quoted.flatMap(q => cast.filter(c => RegionLand.confusable(q, c)).map(c => `${q} ~ ${c}`))).toEqual([]);
  });
});

// The shaft a level's air comes by has a room at its foot and a head in the woods: a page headed "the sounding-shaft"
// had led "Up to the sounding-shaft" (OR-11894).
describe('a deep\'s way out by its shaft', () => {
  it('is called one thing below and another above', () => {
    const named = Object.values(DeepPurposes.all).flatMap(p => p.woods?.top
      ? [{ top: p.woods.top, below: p.roles.vent?.names ?? [] }] : []);
    expect(named.length).toBeGreaterThan(0);
    expect(named.filter(n => n.below.includes(n.top))).toEqual([]);
  });
});

// Nor is a room below called as the first town's own middle is: "The landing", three levels under the ground, had
// beside it "To the landing at Streamvillage" (impatient-presser-v3-9, P74; OR-13060).
describe('a deep\'s rooms', () => {
  it('are none of them called as the heart of a town is, less the town\'s name', () => {
    const { foundings } = JSON.parse(readFileSync('data/generation/scenes/foundings.json', 'utf8')) as {
      foundings: Record<string, { heart?: string[] | Record<string, string> }> };
    const hearts = new Set(Object.values(foundings).flatMap(f => Object.values(f.heart ?? {}))
      .map(h => h.replace(/ (?:at|of) \{name\}$/, '')));
    expect(hearts).toContain('the landing');
    const rooms = Object.entries(DeepPurposes.all).flatMap(([art, p]) => Object.values(p.roles)
      .flatMap(r => (r.names ?? []).map(name => ({ art, name }))));
    expect(rooms.length).toBeGreaterThan(20);
    expect(rooms.filter(r => hearts.has(r.name))).toEqual([]);
  });
});

// The priest's counsel is of what lies past a level, and some levels are called by where they are: "Past under the
// halls it is worse" (OR-2506).
describe('a deep\'s levels, in the priest\'s counsel', () => {
  it('are said as places', () => {
    const names = Object.values(DeepPurposes.all).flatMap(p => p.levels.flatMap(l => l.names));
    expect(names).toContain('under the halls');
    const levels = names.map((name, index) => ({ id: `l${index}`, name, index }));
    const bands = levels.map(l => ({ level: l.index, room: '', species: 'bones', keeps: true }));
    const plan = { layout: { levels }, content: [], bands };
    const said = WoodsCounsel.lines({ t: 's', w: 's_ud', priest: 'keeper' }, plan as never,
      () => [{ kind: 'reduction', unless: ['bludgeoning'] }]).join('\n');
    expect(said).toContain('Past the rooms under the halls it is worse');
    expect(said).not.toMatch(/\b[Pp]ast (under|below|beneath) /);
  });
});
