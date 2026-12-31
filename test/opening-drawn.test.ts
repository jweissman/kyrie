import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Creation } from '../web/engine/creation';
import { EngineCreation } from '../web/engine/engine-creation';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { Origins } from '../src/world/origins';
import { FirstTurns } from '../src/world/first-turns';
import { OriginPrologue } from '../src/world/origin-prologue';
import { WorldAssembler } from '../src/world/world-assembler';
import type { Setting } from '../src/creation/protocol';
import ratchet from './opening-drawn.baseline.json';

// The opening drawn (the owner, 30 November: "I'm bored to tears with the opening (copying the writing) and we really
// need to add variation"). Every life of the reference country had begun with the brothers' letter, its first origin,
// since the life before is not asked there (OR-2227). Now a life's reason for coming is drawn among those that fit its
// calling and its standing, by who it is (CreationFlow.circumstance), and whom it meets on the way in is its own too
// (Origins.meeting). Sixty lives on s0, made as creation makes them: the first scenes and first acts counted and held
// by a ratchet (opening-drawn.baseline.json), none of the reasons more than half of them; and each meeting's answers
// a real choice that later play reads.
const callings = ['warrior', 'mage', 'thief', 'monk', 'ranger'];
const standings = ['hero', 'commoner', 'hero', 'aristocrat', 'hero', 'commoner', 'prince'];
const life = (setting: Setting, i: number, name?: string) => {
  const made = new EngineCreation();
  made.begun(setting, { campaign: 'world', seed: 's0' });
  made.choose('presenting', ['she', 'he', 'they'][i % 3]!);
  const standing = standings[i % standings.length]!;
  if (standing !== 'hero') { made.choose('standing', standing); }
  // A house's heir takes its one calling, not asked.
  if (standing !== 'aristocrat') { made.choose('calling', callings[i % callings.length]!); }
  if (name) { made.choose('name', name); }
  return made.starting();
};
const begun = async (n: number, mages: readonly string[] = []) => {
  const setting = await new Creation().generate('s0', undefined, NodeBundleSource.shared);
  const loaded = await Origins.load(NodeBundleSource.shared), region = WorldAssembler.region('s0', [0, 0]);
  const lives = Array.from({ length: n }, (_, i) => life(setting, i));
  return [...lives, ...mages.map(name => life(setting, 1, name))].map(s => {
    const member = s.party[0]!;
    const origin = loaded.find(o => o.manifest.id === s.origin)!.manifest;
    const met = Origins.met(origin, region, [], member);
    return { origin: origin.id, met, member, scene: `${origin.id}:${met ?? 'under a roof'}`, act: met ?? origin.id };
  });
};

// Sixty lives, and beside them eight mages, each of a name of her own: a reason is drawn by who the life is, and the
// mages of one world, who alone are sent by the brothers, have three names between them. Begun once for the file.
const mages = ['Ada', 'Bryn', 'Cass', 'Dell', 'Esme', 'Fay', 'Greta', 'Ines'];
let sixty: ReturnType<typeof begun> | undefined;
const first = () => sixty ??= begun(60, mages);

describe('the opening, drawn', () => {
  it('begins sixty lives on s0 in many first scenes and first acts, none of them every other life\'s', async () => {
    const all = await first(), lives = all.slice(0, 60);
    const scenes = new Set(lives.map(l => l.scene)), acts = new Set(lives.map(l => l.act));
    expect(scenes.size).toBeGreaterThanOrEqual(ratchet.scenes);
    expect(acts.size).toBeGreaterThanOrEqual(ratchet.acts);
    const most = Math.max(...[...new Set(lives.map(l => l.origin))].map(o => lives.filter(l => l.origin === o).length));
    expect(most).toBeLessThanOrEqual(lives.length / 2);
    // And every reason for coming that fits any calling is some life's (OR-1990: the hills had been no one's); a debt
    // fits none, and is had by its name alone (DR-092).
    const fits = (await Origins.load(NodeBundleSource.shared)).filter(o => o.manifest.fits?.callings?.length !== 0);
    const offered = (await new Creation().generate('s0', undefined, NodeBundleSource.shared)).origins!.map(o => o.id);
    expect([...new Set(all.map(l => l.origin))].sort())
      .toEqual(offered.filter(id => fits.some(o => o.manifest.id === id)).sort());
    // The brothers' errand only for those who read the old script, and not every one of them.
    expect(all.filter(l => l.origin === 'order').every(l => ['mage', 'mystic'].includes(l.member.classId!))).toBe(true);
    // A house's heir comes on its house's business, over the hills: no debt, no dead man's map.
    expect(lives.filter(l => ['aristocrat', 'prince'].includes(l.member.standing ?? '')).map(l => l.origin)
      .every(o => o === 'wanderer')).toBe(true);
  }, 10000);
  it('begins the same life the same way, and a life scripted without a sign meets what its country meets', async () => {
    const a = (await first()).slice(0, 20), b = await begun(20);
    expect(a.map(l => l.scene)).toEqual(b.map(l => l.scene));
    const region = WorldAssembler.region('s0', [0, 0]);
    expect(Origins.meeting(region, 'wanderer', { name: 'Aud', raceId: 'human', classId: 'warrior' }))
      .toBe(Origins.meeting(region, 'map'));
  }, 10000);
  // Each meeting's answers change what later play reads: a fact a later rule, talk or act asks after (the wagoner at
  // the inn, willing to come, only for one who got him out of the ditch), or what the company holds; and no two of
  // its answers change the same things.
  it('makes every answer of every meeting a choice that later play reads', () => {
    const road = OriginPrologue.template.sections.filter(s => s.group === 'road');
    expect(road.map(m => m.option).sort()).toEqual(['carter', 'gatherer', 'pedlar', 'poacher', 'woodcutter']);
    // And the first turns a plan may name (FirstTurns), each with what is written of it only where it leads somewhere.
    const turns = FirstTurns.ids.map(option => ({ option, lines: FirstTurns.template.sections
      .filter(s => s.group === 'turn' && s.option === option).flatMap(s => s.lines) }));
    const meetings = [...road, ...turns];
    for (const m of meetings) {
      const statements = m.lines.join('\n').split(/\n(?= {2}(?:Topic|Action|Rule|Observe|Person|Thing|Entity|Initially|\/\/) )/);
      const answers = statements.filter(s => new RegExp(`^  (?:Topic|Action) ${m.option}_`).test(s)
        && /Assert answered\(actor\)|Assert state\(/.test(s));
      const later = statements.filter(s => !answers.includes(s)).map(s => s.replace(/"[^"]*"/g, '')).join('\n');
      const writes = (s: string) => [...s.matchAll(/Assert (\w+\([^)]*\))/g)].map(x => x[1]!)
        .filter(w => !/^(answered|knows)\(/.test(w) && later.includes(w));
      const holds = (s: string) => [...s.matchAll(/(Give \w+|(?:In|De)crease quantity\(actor, gold\))/g)]
        .map(x => x[1]!);
      const profiles = answers.map(s => [...writes(s), ...holds(s)].sort().join(' '));
      expect([m.option, answers.length >= 3]).toEqual([m.option, true]);
      // Every answer but walking on changes something read later; walking on is the one that changes nothing.
      expect([m.option, profiles.filter(p => !p).length <= 1]).toEqual([m.option, true]);
      expect([m.option, new Set(profiles).size]).toEqual([m.option, profiles.length]);
      // And one answer opens a later act: someone at the inn who would come along; or, of the turn told in a plan's own
      // words (OR-13847), whose asker may be a wolf and promises no company, what was found where it leads, to be told.
      const opens = m.option === 'word' ? /Topic word_told .*when knows\(actor, turntruth\)/
        : new RegExp(`Topic ${m.option}_come .*when .*wayIn\\(`);
      expect([m.option, opens.test(m.lines.join('\n'))]).toEqual([m.option, true]);
    }
  });
});

describe('the opening\'s ratchet', () => {
  it('is kept as it reads', () => {
    expect(JSON.parse(readFileSync('test/opening-drawn.baseline.json', 'utf8')).scenes).toBe(ratchet.scenes);
  });
});
