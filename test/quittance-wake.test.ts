import { describe, expect, it } from 'bun:test';
import type { Journey } from '../src/session/journey';
import { City, Q } from './support/quittance';

// Mr Teague's Wake (q_wake.kyr, prefix wk_). Every road to who is paid, and what follows. A check's die is fixed by the
// seed and the moment, so each journey names the seed on which its checks come as the story needs them. Days are the
// clock's own: the first morning is day 1; the Providence pays at four on day 3 (watch 336).
const P = (...c: string[]) => ({ party: c.map((classId, i) => ({ name: `M${i}`, raceId: 'human', classId })) });
const start = async (seed: string, ...classes: string[]) => {
  const j = await City.start(seed, P(...(classes.length ? classes : ['bard', 'warrior', 'cleric']))); await j.play(...City.honest); return j;
};
const house = ['=day 2 11:00', '>quittance__teague_front'];
const pos = (j: Journey) => j.measure(Q('wk_pos'), Q('wk_fusby'));
const mood = (j: Journey) => j.measure(Q('wk_mood'), Q('wk_fusby'));
const rel = (j: Journey, r: string) => City.has(j, r, 'party');
// Let Fusby speak of his own accord until he has said n phrases (the cage open and the bird easy).
const runTo = async (j: Journey, n: number) => { for (let i = 0; i < 120 && pos(j) < n; i++) { await j.play('=+2'); } };
// The cloth off, Fusby easy (two walnuts), and left to say his whole repertoire to an empty room, adjuster not
// listening.
const exhaust = async (j: Journey) => { await j.play(...house, 'Take the cloth off', 'Give Fusby a walnut', 'Give Fusby a walnut'); await runTo(j, 6); };
// Until Fusby has said n phrases with the adjuster by the cage: sing when he will take it, or wait, and ask the
// adjuster to sit again.
const said = async (j: Journey, n: number) => {
  for (let i = 0; i < 40 && pos(j) < n; i++) {
    if (j.matches('Ask Mr Fettiplace to take a chair').length && !rel(j, 'wk_closed')) { await j.play('Ask Mr Fettiplace to take a chair'); }
    if (j.matches('Sing to Fusby').length) { await j.play('Sing to Fusby'); } else { await j.play('=+1'); }
  }
};

describe('Mr Teague wake', () => {

  it('a failed song makes him sulk and mimic; failure is a loss of mood and no more', async () => {
    let seen = false;
    for (const seed of ['a', 'd', 'f', 'g']) {
      const j = await start(seed, 'warrior', 'cleric', 'ranger');
      await j.play(...house, 'Take the cloth off', 'Give Fusby a walnut', 'Sing to Fusby');
      if (mood(j) === 0 && pos(j) === 0) {
        seen = true;
        expect(City.pages(j, j.taken.length - 1)).toContain('cruel and exact impression');
        expect(j.choices().some(c => /Sing to Fusby/.test(c.label))).toBe(false);
        break;
      }
    }
    expect(seen).toBe(true);
  }, 300000);

  it('planted words: a clean plant makes the lodger the one he meant to adjuster and Fusby alike; the Hall will hear it', async () => {
    const j = await start('d', 'thief', 'bard', 'cleric');
    await exhaust(j);
    expect(pos(j)).toBe(6);
    expect(City.knows(j, 'wk_last')).toBe(true);
    await j.play('Ask Mr Fettiplace to take a chair', "Teach Fusby a sentence for the adjuster: 'To Ros");
    expect(rel(j, 'wk_plantL')).toBe(true);
    await said(j, 7);
    expect(pos(j)).toBe(7);
    expect(rel(j, 'wk_heardPL')).toBe(true);
    await j.play('Ask Mr Fettiplace to write his report now');
    expect(rel(j, 'wk_paid_lodger')).toBe(true);
    expect(rel(j, 'wk_fraud')).toBe(true);
    expect(City.regard(j, 'providence')).toBe(1);
  }, 400000);
});

describe('Mr Teague wake, continued', () => {
  it('a bungled plant comes back in the company voice and the claim is struck', async () => {
    const j = await start('c', 'thief', 'bard', 'cleric');
    await exhaust(j);
    await j.play('Ask Mr Fettiplace to take a chair', "Teach Fusby a sentence for the adjuster: 'To the Admiral");
    expect(rel(j, 'wk_exposed')).toBe(true);
    expect(rel(j, 'wk_plantW')).toBe(false);
    await said(j, 7);
    expect(rel(j, 'wk_heardX')).toBe(true);
    await j.play('Ask Mr Fettiplace to write his report now');
    expect(rel(j, 'wk_paid_none')).toBe(true);
    expect(rel(j, 'wk_slighted_providence')).toBe(true);
    expect(City.regard(j, 'providence')).toBe(0);
  }, 400000);

  it('reading the widows is a try; it fails without the rest, and the argument then fails before the adjuster', async () => {
    let seen = false;
    for (const seed of ['a', 'd', 'e', 'g', 'h']) {
      const j = await start(seed, 'warrior', 'ranger', 'thief');
      await j.play(...house, 'Watch the two Rosalinds');
      if (!City.knows(j, 'wk_hands')) { seen = true; expect(City.knows(j, 'wk_meant')).toBe(false); break; }
    }
    expect(seen).toBe(true);
  }, 300000);

  it('neither paid: letting the Office keep it earns the third, and a slight', async () => {
    const j = await start('b');
    const gold0 = City.gold(j);
    await j.play(...house, 'Tell Mr Fettiplace that the Providence had better keep it');
    expect(City.gold(j)).toBe(gold0 + 15);
    expect(rel(j, 'wk_paid_none')).toBe(true);
    expect(rel(j, 'wk_slighted_providence')).toBe(true);
    expect(rel(j, 'wk_friend_wife') || rel(j, 'wk_friend_lodger')).toBe(false);
  }, 200000);

  it('the last words are directions: worked out by lore (a mage), or told by the friend (the lodger who sat)', async () => {
    const j = await start('b', 'mage', 'warrior', 'cleric');
    await exhaust(j);
    expect(City.knows(j, 'wk_last')).toBe(true);
    expect(City.knows(j, 'd_way_teague')).toBe(false);
    await j.play("Work out what Mr Teague's last words");
    expect(City.knows(j, 'd_way_teague')).toBe(true);
    expect(rel(j, 'teagueCombination')).toBe(true);
    const k = await start('b');
    await k.play('=day 1 21:30', '>quittance__teague_front', 'Sit the wake through the night');
    expect(rel(k, 'wk_sat')).toBe(true);
    await k.play('Ask Mrs Teague where he went', 'Take the cloth off', 'Give Fusby a walnut', 'Give Fusby a walnut');
    await runTo(k, 6);
    expect(City.knows(k, 'wk_last')).toBe(true);
    await k.play('Ask Miss Harbottle, quietly, what');
    expect(City.knows(k, 'd_way_teague')).toBe(true);
    expect(rel(k, 'teagueCombination')).toBe(true);
  }, 600000);

  it('sitting the night, the lodger paid, the hearth is kept; Fusby goes to the Hall as a witness and is as good as his word', async () => {
    const j = await start('b');
    await j.play('=day 1 21:30', '>quittance__teague_front', 'Sit the wake through the night');
    await j.play('=day 2 11:30', 'Take the cloth off', 'Give Fusby a walnut', 'Ask Mr Fettiplace to take a chair', 'Sing to Fusby', 'Sing to Fusby', 'Ask Mr Fettiplace to write his report now');
    expect(rel(j, 'wk_paid_lodger')).toBe(true);
    await j.play('Ask Miss Harbottle whether the lamp by the coffin');
    expect(j.holds(Q('keeper'), Q('hill'))).toBe(true);
    await j.play('Ask Tabitha whether Fusby might be carried');
    expect(j.holds(Q('witness'), Q('wk_fusby'))).toBe(true);
    await j.play('=day 7 09:00');
    expect(j.at(Q('wk_fusby'))).toBe(Q('hall_five'));
    await j.play('>quittance__hall_five');
    expect(City.pages(j, j.taken.length - 1)).toContain('Hold the line!');
    expect(rel(j, 'wk_testified')).toBe(true);
    expect(rel(j, 'wk_slighted_lamprey')).toBe(true);
    expect(City.regard(j, 'providence')).toBe(1);
  }, 600000);

  it('a bird taught a lie testifies to it before the Five, and the Providence turns round', async () => {
    const j = await start('d', 'thief', 'bard', 'cleric');
    await exhaust(j);
    await j.play('Ask Mr Fettiplace to take a chair', "Teach Fusby a sentence for the adjuster: 'To Ros");
    await said(j, 7);
    await j.play('Ask Mr Fettiplace to write', 'Ask Tabitha whether Fusby might be carried');
    expect(City.regard(j, 'providence')).toBe(1);
    await j.play('=day 7 09:00', '>quittance__hall_five');
    expect(rel(j, 'wk_slighted_providence')).toBe(true);
    expect(City.regard(j, 'providence')).toBe(0);
  }, 600000);

});
