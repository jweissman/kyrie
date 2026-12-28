import { afterAll, describe, expect, it } from 'bun:test';
import { Canon } from '../src/canon/canon';
import { CompanySitters } from '../src/paintings/company-sitters';
import { Joiners } from '../src/paintings/joiners';
import { Likeness } from '../src/paintings/likeness';
import { LikenessWords } from '../src/paintings/likeness-words';
import { Sittings } from '../src/paintings/sittings';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlaySession } from '../src/session/play-session';
import { ScreenModel } from '../src/ui/screen-model';
import { WorldAssembler } from '../src/world/world-assembler';
import '../src/ui/portraits';

// In a drawn country the player's life, and everyone who could come to go with them, is painted as one of the owner's
// sitters who stand for a company (DR-487, OR-12616), so that whoever they become stands with the others on one ground.
// No two of them share a face, and nobody else in the world wears one of theirs: the face someone is met in is the
// face they are hired with. Held in worlds of three seeds, never by who is in them.
describe('a company painted from the sitters', () => {
  const worlds: { remove?: () => unknown }[] = [], keepers: Record<string, (string | undefined)[]> = {};
  afterAll(async () => { for (const w of worlds) { await w.remove?.(); } });
  const seeds = ['a1', 's0', 'thorn'];
  it('is of one make, no face of theirs worn by another', async () => { for (const seed of seeds) { await one(seed); } }, 120000);
  const one = async (seed: string) => {
    const w = await WorldAssembler.assemble(seed, NodeBundleSource.shared, {
      origin: seed === 'a1' ? 'wager' : 'wanderer', party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', pronouns: 'she' }] });
    worlds.push(w as { remove?: () => unknown });
    const { campaign } = await PlaySession.start(w.path, seed, w.source), { readout, module } = campaign;
    const me = ScreenModel.build(campaign).party[0]!.face!.id;
    expect(CompanySitters.stands[me]?.includes('warrior')).toBe(true);
    const who = [...Joiners.of(campaign)].filter(id => id !== campaign.playerActor).flatMap(id => {
      const [m, ...others] = readout.inhabitants[id] ?? [], c = readout.creatures.find(x => x.id === m);
      return c && !others.length && c.raceId === 'human' && c.classId && Canon.classes[c.classId]?.adventuring !== false
        ? [{ id, name: module.entities.find(e => e.id === id)!.name, face: Sittings.of(campaign, id) }] : [];
    });
    expect(who.length).toBeGreaterThan(3);
    expect(who.filter(x => !x.face || !CompanySitters.stands[x.face] || !Likeness.sitter(x.face))).toEqual([]);
    const faces = [me, ...who.map(x => x.face!)];
    expect(faces.filter((f, i) => faces.indexOf(f) !== i)).toEqual([]);
    const worn = Sittings.written(campaign).filter(([id, f]) => f && faces.includes(f) && !who.some(x => x.id === id));
    expect(worn).toEqual([]);
    // A child is painted as one, or by nobody, and nobody grown as a child (OR-12900): the boy with the hare whom a
    // life begun by the wager meets, who could come along, had been the youngest who sat for a company, a grown man.
    const kids = Sittings.written(campaign).map(([id, face]) => {
      const [name = '', ...role] = module.entities.find(e => e.id === id)!.name.split(', ');
      return { id, face, child: LikenessWords.small({ name, role: role.join(', ') }),
        shown: !!Likeness.sitter(face ?? '')?.years };
    });
    expect(kids.filter(k => k.child ? !!k.face && !k.shown : k.shown)).toEqual([]);
    expect(kids.filter(k => k.child && k.shown).length).toBeGreaterThan(0);
    keepers[seed] = module.entities.filter(e => /^region__s\d+_innkeeper$/.test(e.id))
      .map(e => Sittings.of(campaign, e.id));
  };
  // The first town's innkeeper is not one face in every world (CO-03): a generated country's people are painted by a
  // hash of their world and their id, and a work's own painting (the tavernkeeper's) is one worker's in a world, the
  // first by that hash; every other of the work is painted by their station. By id alone, a1's and thorn's first
  // innkeepers had both been the art-dealer, and so had wren's and ember's.
  it('leaves two worlds\' first innkeepers two faces, and the tavernkeeper\'s painting to one innkeeper at most', () => {
    const { a1, thorn } = keepers;
    expect(a1![0]).toBeDefined();
    expect(a1![0]).not.toBe(thorn![0]);
    for (const world of [a1!, thorn!]) { expect(world.filter(f => f === 'tavernkeeper').length).toBeLessThanOrEqual(1); }
  });
});
