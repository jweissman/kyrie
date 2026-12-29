import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Overlays } from '../../src/overlays';
import { OldTies } from '../../src/world/old-ties';
import { Words } from '../../src/presentation/words';
import { VoiceContext } from '../../src/narrative/voice-context';
import { Tiny } from '../support/tiny';

// Somebody in the first town knew whoever has come, by what they did before, and wants one thing of them (OR-11387).
class Tie {
  static readonly backgrounds = Object.entries(Overlays.catalog).filter(([, o]) => o.contact);
  // A room with its keeper, and the tie of a background: the module's own lines, in the world they are written for.
  static async of(id: string, seed = 's0', { more = '', turns = 0 } = {}): Promise<Tiny> {
    const past = Overlays.catalog[id]!, lines = OldTies.lines(past.contact!.text, OldTies.wants[past.kind]!, turns);
    const own = lines.filter(l => !/^(Module|\}| {2}(Entity|Place|Goal) )/.test(l)).join('\n').replaceAll('keeper', 'finnan');
    const t = await Tiny.start(`
      Place lane "the lane" is room outdoors.
      Place room "the house" is room indoors.
      Passage door "the door" is doorway between lane and room taking 1 minute.
      Company party "You" of 1 at lane.
      Person finnan "Finnan" at room { Role "an innkeeper". Peaceable. Pronouns he. }
      ${own} ${more} Goal false.`, { horizon: ['bonds', 'services'], seed,
      party: [{ name: 'Averil', raceId: 'human', classId: past.requiredClass ?? 'thief', backgroundId: id, level: 1 }] });
    await t.perform(this.row(t, 'go('));
    await t.perform(this.row(t, 'talk_to('));
    return t;
  }
  static row(t: Tiny, act: string): string { return t.session.campaign.offered().find(o => o.id.includes(act))?.id ?? ''; }
  static told(t: Tiny): string { return (t.leaf.exchange?.lines ?? []).map(l => l.text).join(' '); }
  static standing(t: Tiny): number { return t.world.number(ModuleWriter.call('standingWith', 't__finnan', 'party')); }
  static grateful(t: Tiny): boolean { return t.world.test(ModuleWriter.call('grateful', 't__finnan', 'party')); }
}
describe('somebody who knew you', () => {
  it('is said to whoever has come in words that are theirs, of every background', () => {
    expect(Tie.backgrounds.length).toBeGreaterThan(100);
    const said = Tie.backgrounds.map(([, o]) => OldTies.toYou(o.contact!.text));
    expect(said.filter(l => /\{member|\bthem\b|\{contact|you (was|does|is|has)\b|and you\b/.test(l))).toEqual([]);
    expect(OldTies.toYou('{contact} keeps a library {member} was once allowed to use.'))
      .toBe('{keeper} keeps a library you were once allowed to use.');
    expect(OldTies.toYou('{contact} and {member} kept the same altar as novices.'))
      .toBe('You and {keeper} kept the same altar as novices.');
    // As something known already, never as what has just been done (OR-13497).
    const known = Tie.backgrounds.map(([, o]) => OldTies.known(o.contact!.text));
    expect(known.filter(l => !/^You (and|know) \{keeper\} /.test(l))).toEqual([]);
    expect([...new Set(Tie.backgrounds.map(([, o]) => o.kind))].sort()).toEqual(Object.keys(OldTies.wants).sort());
    // And each act is told back as done ("You mend Finnan's clock."), never as its row again.
    const acts = Object.values(OldTies.wants).map(w => w.act);
    expect(acts.filter(act => !Words.echo(act).startsWith('You '))).toEqual([]);
    // Each short enough to stand whole on its row on a phone.
    expect(acts.filter(act => act.replace('{keeper}', 'Samwise').length > 22)).toEqual([]);
  });
  it('says how they knew whoever has come, and wants one thing, by what was done before', async () => {
    const soldier = await Tie.of('soldier'), scribe = await Tie.of('scribe');
    expect(Tie.told(soldier)).toBe('You know Finnan of old, who served in the same company as you. ‘Two men come for money today. They say it is for the lamps.’');
    expect(Tie.told(scribe)).toContain('‘This came wrapped round a cheese. Can you read it?’');
    expect([Tie.standing(soldier), Tie.row(soldier, 'tie_help(') !== '']).toEqual([0, true]);
    expect(JSON.stringify(soldier.leaf)).toMatch(/Stand in the door · [\w ]+ · one try/);
  });
  // Naivara had said "A stranger!" as a road walked with her years ago was about to be told (OR-12610).
  it('is greeted as no stranger, whoever knew them', async () => {
    const t = await Tie.of('scribe', 's0', { more: 'Person oswy "Oswy" at room { Role "a carter". Peaceable. Pronouns he. }' });
    const known = (who: string) => VoiceContext.of(t.campaign, { kind: 'address', actor: who }, new Set()).known;
    expect([known('t__finnan'), known('t__oswy')]).toEqual(['yes', undefined]);
  });
  // Said with what the letter brought, it had pushed the answers off a phone's page; and Finnan had said in one breath
  // that a soldier was not from here and that he had served beside him (25 December).
  it('is said a turn after whatever whoever knew them was waiting for', async () => {
    const t = await Tie.of('scribe', 's0', { turns: 1, more: `Initially Assert expects(finnan, party).
      Topic give with finnan "Give Finnan the letter" when expects(finnan, actor) once { Says "'So the Prior sent you.'".
        On discuss { Retract expects(finnan, actor). } }
      Topic news with finnan "Ask Finnan for news" when not expects(finnan, actor) once { Says "'None,' says Finnan.". }` });
    const told: boolean[] = [Tie.told(t).includes('cheese')];
    for (const row of ['give(', 'news(']) {
      expect(Tie.row(t, 'tie_help(')).toBe('');
      await t.perform(Tie.row(t, row));
      told.push(Tie.told(t).includes('cheese'));
    }
    expect([told, Tie.row(t, 'tie_help(') !== '']).toEqual([[false, false, true], true]);
  });
  // Oswy Hart asked about his missus, it had been Fargrim who said that he had served beside them (OR-12148).
  it('is said in no one else\'s talk, and once they are turned to again', async () => {
    const t = await Tie.of('scribe', 's0', { turns: 1, more: `
      Person oswy "Oswy" at room { Role "a carter". Peaceable. Pronouns he. }
      Topic missus with oswy "Ask Oswy about the missus" when true once { Says "'Gone to her sister,' says Oswy.". }
      Topic road with oswy "Ask Oswy about the road" when true once { Says "'Wet,' says Oswy.". }` });
    const told: boolean[] = [];
    for (const row of ['talk_to(party,t__oswy', 'missus(', 'road(', 'talk_to(party,t__finnan', 'wait(']) {
      await t.perform(Tie.row(t, row));
      told.push(Tie.told(t).includes('cheese'));
    }
    expect(told).toEqual([false, false, false, false, true]);
  });
  // One turned to with no leave taken of whoever was talked to first (one hired by the fire walks on, still in talk)
  // had never said it (27 December): only a talk begun after theirs is in its way.
  it('is said by one turned to from another, no leave taken', async () => {
    const t = await Tie.of('scribe', 's0', { turns: 2, more: `
      Person oswy "Oswy" at room { Role "a carter". Peaceable. Pronouns he. }
      Topic news with finnan "Ask Finnan for news" when true once { Says "'None,' says Finnan.". }` });
    const told: boolean[] = [];
    for (const row of ['take_leave(party,t__finnan', 'talk_to(party,t__oswy', 'talk_to(party,t__finnan', 'news(', 'wait(']) {
      await t.perform(Tie.row(t, row));
      told.push(Tie.told(t).includes('cheese'));
    }
    expect([told.filter(Boolean).length, Tie.row(t, 'tie_help(') !== '']).toEqual([1, true]);
  });
  it('remembers what was done for them, and what was not', async () => {
    const ends = new Map<boolean, number>();
    for (let n = 0; n < 24 && ends.size < 2; n++) {
      const t = await Tie.of('soldier', `h${n}`);
      await t.perform(Tie.row(t, 'tie_help('));
      ends.set(Tie.grateful(t), Tie.standing(t));
      expect(Tie.told(t).includes('Finnan is in your debt, and says so.')).toBe(Tie.grateful(t));
      expect(Tie.row(t, 'tie_help(')).toBe('');
    }
    expect(Object.fromEntries(ends)).toEqual({ true: 3, false: 1 });
    const late = await Tie.of('soldier');
    for (let n = 0; n < 26; n++) { await late.perform('wait_hour'); }
    expect([Tie.standing(late), Tie.row(late, 'tie_help(')]).toEqual([0, '']);
  }, 20000);
});
