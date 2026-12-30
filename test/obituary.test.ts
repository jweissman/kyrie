import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlaySession } from '../src/session/play-session';
import { Obituary } from '../src/narrative/obituary';
import { ModuleWriter, type Change } from 'kyr-lang';
import { Played } from './support/played';

// How it came to this, when nobody is left standing, as the company would tell it: what it was doing when it was
// set upon, and who struck the last blow, by what the company knew them as. Found when a1's company was killed by
// the bone hounds of the king-barrow's mourners' hall while one of them reached for a cloak-pin, and the ending said
// "while you were busy: collect a gold cloak-pin" and named the killer "Knitted bone hound 1". One of a band is named
// by its place in the band, as a fight is told after it (see BandNames).
describe('the ending', () => {
  it('says what the company was about, and who killed it, as the company knew them', async () => {
    const w = await WorldAssembler.assemble('a1', NodeBundleSource.shared,
      { origin: 'wanderer', party: [{ name: 'Wenna', raceId: 'human', classId: 'cleric' }] });
    const s = await PlaySession.start(w.path, 'a1', w.source), hall = 'region__w8_halls_mourners';
    const c = s.campaign as unknown as { world: { apply(c: Change[]): unknown }; commit(w: unknown): void };
    c.commit(c.world.apply([{ kind: 'assert', call: ModuleWriter.call('at', 'party', hall) },
      { kind: 'retract', call: ModuleWriter.call('unlit', hall) }]));
    for (let i = 0; i < 30 && s.campaign.readout.creatures.some(x => s.campaign.readout.partyIds.includes(x.id)
      && x.state.hp > 0); i++) { await Played.leg(s, 'wait'); }
    const told = Obituary.of(s.campaign);
    expect(told.title).toBe('Wenna is dead');
    // Set upon as she waits, or, by a band that warns before it comes on, where she stood her ground (which of them has
    // the hall is the world's own draw: OR-11175).
    const about = /^You were set upon as you went to wait a while\.$|^It began when you stood your ground against the /;
    expect(told.lines.filter(l => about.test(l)).length).toBe(1);
    // Whoever keeps the haulage way (the bone hounds when this was written; a party drawn from the bestiary now).
    // What struck the last blow, as known: one of the band, or a wound one of them gave (bleeding from a hound's bite),
    // by its condition's name: since the tactics of 7 November Wenna bleeds to death of Orsino's bleed, which had been
    // told by its id, "Bleed struck the last blow".
    // (The mourners' hall holds a1's ghouls since OR-1234, whose sickness can be the last of it: "Diseased".)
    const blow = /^(The [a-z -]+|Bleeding|Poison|Diseased) struck the last blow/;
    expect(told.lines.some(l => blow.test(l))).toBe(true);
    expect(told.lines.join(' ')).not.toMatch(/hound \d/);
  }, 60000);
});
