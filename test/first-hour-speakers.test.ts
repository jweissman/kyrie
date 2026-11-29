import { describe, expect, it } from 'bun:test';
import { FirstSpeakers, type Spoken } from './support/first-speakers';
import { SpeechProse } from '../src/presentation/speech-prose';
import { SpeechTurns } from '../src/presentation/speech-turns';

// The first hour's speakers (OR-2503, the owner's play of 29 November: "Orym told me five different things"; "Again
// Aster says way too many things to me"): the reference town's trader, its dealer in what the woods give and its
// shrine's keeper, every answer each gives as a drawn world writes it, in four worlds: Orym the dealer of Tussaael
// (s1938), Aster the dealer of Greybridge (s481), Aster the keeper of Reedby's shrine (s760) and the stock world (s0).
// Each passes the prose rules on dialogue (SpeechProse: no cluster word, run-on, endless list or clutter; overuse is
// the corpus's ratchet's, test/small/speech-prose, since "the old woods" is a place's name), and says each answer in
// turns of three things or five lines. A line put among theirs breaking a rule is found; taken out, they pass again.
const worlds: Record<string, Spoken[]> = {};
const of = async (seed: string) => worlds[seed] ??= await FirstSpeakers.of(seed);
const faults = (spoken: Spoken[]) => spoken.flatMap(s => SpeechProse.faults(s.text).map(f => `${s.seed} ${s.topic}: `
  + `${f.rule} [${f.match}] ${f.sentence}`));
const over = (spoken: Spoken[]) => spoken.filter(s => SpeechTurns.turns(s.text).some(t => SpeechTurns.over(t)))
  .map(s => `${s.seed} ${s.topic}: ${s.text}`);
describe('the first hour\'s speakers', () => {
  it('are Orym and Aster where the owner met them', async () => {
    const who = async (seed: string, role: string) => (await of(seed)).find(s => s.who.endsWith(`_${role}`))?.name;
    expect(await who('s1938', 'innkeeper')).toBe('Orym');
    expect(await who('s481', 'innkeeper')).toBe('Aster');
    expect(await who('s760', 'priest')).toBe('Aster');
  }, 30000);
  it('say nothing the prose rules find, and each answer in turns of three things or five lines', async () => {
    const all = (await Promise.all(['s1938', 's481', 's760', 's0'].map(of))).flat();
    expect(all.length).toBeGreaterThan(60);
    for (const role of FirstSpeakers.roles) { expect(all.some(s => s.who.endsWith(`_${role}`))).toBe(true); }
    expect(faults(all)).toEqual([]);
    expect(over(all)).toEqual([]);
  }, 30000);
  it('find a line put among theirs that breaks a rule, and pass once it is taken out', async () => {
    const orym = (await of('s1938')).filter(s => s.name === 'Orym');
    const broken = { ...orym[0]!, text: "'Something is up there, just past the stones, and the stair, and the wall.'" };
    expect(faults([...orym, broken]).length).toBeGreaterThan(0);
    expect(faults(orym)).toEqual([]);
  }, 30000);
});
