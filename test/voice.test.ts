import { describe, expect, it } from 'bun:test';
import { DrawnWorld } from '../src/composition/drawn-world';
import { Journey } from '../src/session/journey';
import { PlaySession } from '../src/session/play-session';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlayerView } from '../src/presentation/player-view';
import { ModuleWriter } from 'kyr-lang';
import { Voice } from '../src/narrative/voice';
import { VoiceReview } from '../src/narrative/voice-review';
import type { CampaignEvent } from '../src/record/command-event';
import { Played } from './support/played';
import { Called } from './support/called';

// The household: you come home to the farm; the dog meets you in the yard; your brother is in the kitchen and will
// come with you when you ask. What the voice tables say of each, and that it is said as a narrator should say it.
class Household {
  static start() { return PlaySession.start('test/fixtures/household/household.campaign.json', 'h', NodeBundleSource.shared); }
  static async act(s: PlaySession, label: string): Promise<CampaignEvent> {
    const c = PlayerView.choices(s.campaign).find(x => new RegExp(label, 'i').test(x.choice.name));
    if (!c) { throw new Error(`No /${label}/ among ${PlayerView.choices(s.campaign).map(x => x.choice.name).join(' | ')}`); }
    return Played.leg(s, c.choice.id);
  }
}

describe('The voice of the household', () => {
  it('a dog meets you as a dog, once, and is patted as a dog, never twice the same way', async () => {
    const s = await Household.start();
    const yard = await Household.act(s, 'yard gate');
    expect(yard.voiced?.map(v => v.kind)).toEqual(['greet']);
    expect(yard.voiced![0]!.id).toMatch(/^greet\.dog\./);
    const pats: string[] = [];
    for (let i = 0; i < 4; i++) {
      const e = await Household.act(s, 'Make much of Fly');
      expect(e.voiced?.length).toBe(1);
      pats.push(e.voiced![0]!.id);
    }
    expect(pats[0]).toMatch(/^pet\.dog\.first\./);
    expect(pats.slice(1).every(id => /^pet\.dog\.again\./.test(id))).toBe(true);
    expect(new Set(pats).size).toBe(pats.length);
    // Back through the gate and in again: Fly has met you already, and says nothing of it.
    await Household.act(s, 'yard gate'); const again = await Household.act(s, 'yard gate');
    expect(again.voiced ?? []).toEqual([]);
  }, 60000);

  it('your brother comes with you as family, not as a hireling, and is still himself on the road', async () => {
    const s = await Household.start();
    await Household.act(s, 'yard gate'); await Household.act(s, 'back door');
    const joined = await Household.act(s, 'Ask Wat to join');
    const told = joined.voiced?.map(v => v.text).join(' ') ?? '';
    expect(joined.voiced?.[0]?.id).toMatch(/^join\.kin\./);
    expect(told).toContain('Wat');
    expect(told).not.toMatch(/shakes on it|is one of you|hire|coin/);
    expect(s.campaign.world.test(ModuleWriter.call('travelsWith', 'h__brother', 'party'))).toBe(true);
    await Household.act(s, 'back door');
    const asked = await Household.act(s, 'Ask Wat about Father');
    expect(asked.response).toContain('The cart came back');
  }, 60000);

  it('no line is said of someone the company cannot see or is not with', async () => {
    const s = await Household.start();
    for (const step of ['yard gate', 'Make much of Fly', 'back door', 'Ask Wat to join', 'back door', 'yard gate']) {
      const e = await Household.act(s, step), world = s.campaign.world, here = world.one('at', 'party');
      // Of someone: the record keeps what is of nobody too (the morning, the world's own words: see Days, RuleWords).
      for (const v of (e.voiced ?? []).filter(v => v.actor)) {
        const with_ = world.test(ModuleWriter.call('travelsWith', v.actor!, 'party')) || world.one('at', v.actor!) === here;
        expect(with_).toBe(true);
      }
    }
  }, 60000);
});

describe('The voice tables', () => {
  const keys = ['sight', 'bond', 'manner', 'pronoun', 'kind', 'species', 'time', 'shelter', 'moment', 'cause', 'side', 'role', 'slain',
    'sky', 'land', 'crossing', 'size', 'temper', 'mood', 'light', 'number', 'present', 'capability', 'owing', 'asking',
    // The night sky as the sky instrument reads it (NightSkies): a sign rising, whose sign it is, and the month's
    // bright star known by its common name.
    'riding', 'own', 'known',
    // Who did a skilled act, you or a companion (feat: GR-19).
    'by',
    // Whether they go with the company, and whether they are held or lame (OR-10875).
    'going', 'held',
    // What a stranger sees of the company, and the house the speaker keeps (OR-11380).
    'calling', 'station', 'people', 'house',
    // Whether they knew the company before, and its town theirs that it never left; whether anything they gave it is
    // still to do; and whether they come along out of some plight (OR-8043, OR-8011, OR-7995).
    'known', 'home', 'errand', 'plight',
    // Whether they have nothing in hand (OR-12762); and whom of theirs they would leave behind (OR-13187).
    'idle', 'leaves'];
  it('every line has its own id, names only circumstances the narrator knows, and says where it came from', () => {
    const ids = Voice.tables.flatMap(t => t.lines.map(l => l.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const line of Voice.tables.flatMap(t => t.lines)) {
      expect(Object.keys({ ...line.when, ...line.unless }).filter(k => !keys.includes(k))).toEqual([]);
      if (line.id.includes('.orsino.')) { expect(line.source?.orsino).toMatch(/^barks:/); }
    }
  });
  // The verb next to the speaker's name agrees with the speaker, whatever the pronoun said of them (the cold
  // evaluation read "'You,' say the woman in black").
  it('makes a verb before the speaker agree with the speaker', () => {
    const said = (many: boolean) => Voice.render('‘You,’ [say|says] {actor}, neither pleased nor otherwise.',
      { actor: 'the woman in black', pronoun: 'they', many });
    expect([said(false), said(true)]).toEqual(['‘You,’ says the woman in black, neither pleased nor otherwise.',
      '‘You,’ say the woman in black, neither pleased nor otherwise.']);
  });
  it('every line reads whole in every person it may be said of', () => {
    for (const line of Voice.tables.flatMap(t => t.lines)) {
      for (const pronoun of ['he', 'she', 'they', 'it']) {
        const text = Voice.render(line.text, { actor: 'Wat', target: 'the boar', pronoun, place: 'the yard',
          values: { from: 'Hollin', to: 'Brough', way: 'path', behind: 'fen', ahead: 'forest', sign: 'the Hearth',
            signline: 'Where they sit, people gather and stay.', who: 'Wenna', moon: 'a waxing moon',
            star: 'the Ember', question: 'What brings you up here?' } });
        expect(text).not.toMatch(/[{}[\]|]/);
      }
    }
  });
  it('no line reads wrong as told: no doubled word, verb out of agreement, stray space or sentence left open', () => {
    expect(VoiceReview.review().filter(r => r.faults.length).map(r => `${r.id}: ${r.faults.join('; ')}`)).toEqual([]);
    expect(VoiceReview.faults('Wren swears under their their breath ,and they is gone')).toEqual(['a word doubled: their their',
      'a verb that does not agree', 'a space out of place', 'no end to the sentence']);
  });
});

describe('a way across country, told as it goes', () => {
  it('says the land the road runs through, and coming in sight of where it ends', async () => {
    const { WorldAssembler } = await import('../src/world/world-assembler');
    const w = await WorldAssembler.assemble('thorn', NodeBundleSource.shared,
      { origin: 'wanderer', party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
    const s = await PlaySession.start(w.path, 'thorn', w.source);
    const go = async (re: RegExp) =>
      Played.leg(s,
        PlayerView.choices(s.campaign).find(c => re.test(c.choice.name) || re.test(c.choice.id))!.choice.id);
    await go(/_green\)$/);
    // No bar across the road: this is the telling of the way, not a toll on it.
    const c = s.campaign as unknown as { world: { apply(c: unknown[]): unknown }; commit(w: unknown): void };
    c.commit(c.world.apply(s.campaign.world.related('tolls')
      .map(r => ({ kind: 'retract', call: { kind: 'call', name: 'tolls', args: r.args } }))));
    // A road between two towns is seen by its way and ground until its milestone is read (OR-810).
    const out = await go(/^Take the road to the (road between|[\w-]+ road over)/);
    const kinds = (out.voiced ?? []).map(v => v.kind);
    expect(kinds).toContain('journey-depart');
    expect(kinds).toContain('journey-land');
    // On to the town at the far end, not back to the one it left.
    const left = out.action.split(',')[1]!, onward = PlayerView.choices(s.campaign)
      .find(c => /_green\)$/.test(c.choice.id) && !c.choice.id.startsWith(`go(${left},`))!;
    const on = await Played.leg(s, onward.choice.id);
    expect((on.voiced ?? []).some(v => v.kind === 'journey-arrive')).toBe(true);
    // Never the same sentence twice in a row of journeys.
    const said = [...out.voiced ?? [], ...on.voiced ?? []].map(v => v.id);
    expect(new Set(said).size).toBe(said.length);
    // Back the way it came, a way taken before is told by its setting out: not the land again, nor the town coming
    // in sight (the follow-up review read familiar journeys in full).
    const back = (e: { action: string }) => {
      const [, way, from] = /^go\((.+)\)$/.exec(e.action)![1]!.split(',');
      return Played.leg(s, `go(${way},${from})`);
    };
    for (const e of [await back(on), await back(out)]) {
      expect((e.voiced ?? []).map(v => v.kind).filter(k => k === 'journey-land' || k === 'journey-arrive')).toEqual([]);
    }
  }, 60000);
});

describe('the turning points of a fight', () => {
  it('are remarked on now and then, in the fighter\'s own manner, and never twice the same', async () => {
    const { Barks } = await import('../src/narrative/barks');
    const fighters = [{ id: 'a', name: 'Wenna', team: 'fighters', raceId: 'human', equipment: {} },
      { id: 'b', name: 'a cultist', team: 'goblins', raceId: 'human', equipment: {} }] as never[];
    const barks = new Barks(fighters, 'k'), said: string[] = [];
    for (let n = 0; n < 40; n++) {
      const b = barks.of([{ type: 'attack', turn: n, actor: n % 2 ? 'a' : 'b', target: n % 2 ? 'b' : 'a', die: 20, need: 10,
        toHit: 0, armorClass: 10, weapon: 'x', success: true, critical: true }] as never[], n);
      if (b) { said.push(b); }
    }
    expect(said.length).toBeGreaterThan(0);
    expect(said.length).toBeLessThan(40);
    expect(new Set(said).size).toBe(said.length);
  });
  // "You take it, and grunts, and keeps coming" (OR-13700): the verb next to a name is made to agree with it wherever a
  // fight is told, and a second one only where the line is written for it.
  it('make every verb of theirs agree, and not the first alone', async () => {
    const { default: { lines } } = await import('../data/voice/combat.json');
    expect(lines.length).toBeGreaterThan(20);
    expect(lines.map(l => l.text).filter(t => /^\{Actor\} [a-z]+s\b[^:‘']*\band [a-z]+s\b/.test(t))).toEqual([]);
  });
  // "Gunnvor swears under their breath and sets their feet again", of a dwarf woman (round 9, P).
  it('speak of one of the company in the words the world says of her', async () => {
    const { Barks } = await import('../src/narrative/barks');
    // Each of a dozen, by their id a different manner (see Barks.context).
    const said: string[] = [];
    for (let k = 0; k < 12; k++) {
      const fighters = [{ id: `a${k}`, name: 'Gunnvor', team: 'fighters', raceId: 'dwarf', equipment: {} },
        { id: 'b', name: 'a wolf', team: 'beasts', raceId: 'wolf', equipment: {} }] as never[];
      const barks = new Barks(fighters, 'k', new Map([[`a${k}`, 'she']]));
      for (let n = 0; n < 40; n++) {
        const b = barks.of([{ type: 'attack', turn: n, actor: `a${k}`, target: 'b', die: 2, need: 10, toHit: 0,
          armorClass: 10, weapon: 'x', success: false }] as never[], n);
        if (b) { said.push(b); }
      }
    }
    expect(said.join(' ')).toMatch(/\bher\b/);
    expect(said.join(' ')).not.toMatch(/\btheir\b|\bthem\b|\bthey\b/);
  });
});

// Under the ground there is no hour to speak of: Tessary's clerks in a hall under the sea said "Mind how you go in the
// dark" (TS-W19, NAR-06). wren's old workings at night, and its green at the same hour.
describe('the hour, as the voice tables have it', () => {
  it('is night above ground at night, and no hour below it', async () => {
    const { WorldAssembler } = await import('../src/world/world-assembler');
    const { VoiceContext } = await import('../src/narrative/voice-context');
    const { GeneratedWorld } = await import('./support/generated');
    const w = await WorldAssembler.assemble('wren', NodeBundleSource.shared,
      { origin: 'wanderer', party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }], standing: [] });
    const s = await PlaySession.start(w.path, 'wren', w.source);
    await Played.leg(s, 'wait_for_dark');
    const hour = () => { const v = VoiceContext.of(s.campaign, { kind: 'farewell' } as never, new Set()); return [v.time, v.shelter]; };
    expect(hour()).toEqual(['night', 'outdoors']);
    GeneratedWorld.put(s, 'w9_adit_crossing');
    expect(hour()).toEqual(['day', 'underground']);
  }, 120000);
});

// What a companion says is said where they are, and one who has joined the company is where it is: words anchored
// near someone were never heard once they had joined (What Tessary Owes, W4; the drover's son at his father's grave).
describe('a companion\'s own words', () => {
  it('are heard where the company is, once they have joined it', async () => {
    const s = await Household.start();
    for (const step of ['yard gate', 'back door', 'Ask Wat to join', 'back door']) { await Household.act(s, step); }
    const e = await Household.act(s, 'yard gate');
    expect((e.perceptions ?? []).map(p => p.text)).toContain('Wat stops at the gate and looks down the lane, the way Father went with the cart.');
  }, 60000);
});

// Each of Iscoed's three lives is taken by the one it begins beside as the life its opening told (OR-8043): a hand of
// the salt-pans, told by the salter "I can't leave the pans. You can", had been met at the next word with "Holgar takes
// in your road dust", and on the landing of his own town with "A stranger!".
const strange = /stranger|new face|road dust|know you,|not from here|cannot place|You.re back/i;
describe('the one each of Iscoed\'s lives begins beside', () => {
  const begun = async (origin: string) => Journey.of(await DrawnWorld.start('iscoed', { origin,
    party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] }, NodeBundleSource.shared));
  // What somebody says as the company turns to them, by its line's id and its words; and they are left again.
  const met = async (j: Journey, who: string) => {
    await j.play(`Talk to ${who}`);
    const said = j.session.campaign.history.at(-1)!.voiced?.find(v => v.kind === 'address');
    await j.play('Take your leave');
    return { id: said?.id ?? '', text: said?.text ?? '' };
  };
  it('takes a hand of the salt-pans as one of the town\'s own, and so does the town', async () => {
    const j = await begun('pans'), salter = await met(j, Called.town(j).name('merchant'));
    expect(salter.id).toMatch(/^(own|address\.neighbour\.again)/);
    expect(salter.text).not.toMatch(strange);
    await j.play('To the landing at Porthalen');
    for (const who of ['Gwil', 'Ffion Wyn']) { expect((await met(j, who)).text).not.toMatch(strange); }
  }, 60000);
  // Nest, who has just told the heir who she is, only turns to them on being spoken to, and says no more until the gate
  // is shut (herself, and not Nest Read, who waits on the same green in this country: OR-12020; OR-12297).
  it('takes a drover as a cousin, and the heir to the weir as no stranger', async () => {
    const drove = await begun('drove'), weir = await begun('weir');
    const owain = await met(drove, 'Owain'), nest = await met(weir, 'Nest$');
    expect(owain.id).toMatch(/^(own|address\.kin)/);
    expect(nest.id).toBe('own-again');
    expect(nest.text).not.toMatch(/['‘"]\p{L}/u);
    expect(owain.text).not.toMatch(strange);
  }, 60000);
});
