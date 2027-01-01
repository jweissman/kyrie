import { describe, expect, it } from 'bun:test';
import { readFileSync, readdirSync } from 'node:fs';
import { SceneScript, SceneSockets } from 'kyr-lang';
import { Tiny } from '../support/tiny';

// Nobody says of themselves what their own words deny (OR-13152; impatient-presser-v3-10, P64 to P67 and P116): Hilary,
// a mage hired with "I have read eleven books about whoever cut this", held out a letter on the next day: "I never
// learned to read". Whoever a favour is asked by is found among the company; what its words claim of them is said by
// its front matter (`asker: somebody who goes with you, never literate`), and nobody of whom the rules say otherwise
// (data/rules/bonds.kyr) is found for it.
class Said {
  // What each of the rules' words is denied by, where a favour's words say it of whoever asks.
  static readonly denied: Record<string, RegExp> = { literate: /never learned to read|cannot read/i,
    vowed: /my wedding|my (?:wife|husband)\b/i };
  // And what says it of somebody who may be hired, or tells a story on the road.
  static readonly claimed: Record<string, RegExp> = {
    literate: /\bI (?:have |can |could )?(?:read|write|wrote|copy|copied)\b|[Cc]opying the|\bhas read\b/,
    vowed: /\b[Mm]y abbot|\b[Aa] (?:nun|monk)\b/ };
  // The callings the rules say it of.
  static callings(word: string): string[] {
    const rules = readFileSync('data/rules/bonds.kyr', 'utf8');
    const marks = [...rules.slice(rules.indexOf(`Query ${word}(`)).split('\n')[0]!.matchAll(/ and (\w+)\(\?k\)/g)];
    return marks.flatMap(([, mark]) => [...rules.matchAll(new RegExp(`Assert ${mark}\\(calling_(\\w+)\\)`, 'g'))]
      .map(m => m[1]!));
  }
  static readonly bricks = readdirSync('data/situations').filter(id => !id.includes('.')).flatMap(id => {
    const path = `data/situations/${id}/situation.scene`;
    try { return [{ id, text: readFileSync(path, 'utf8') }]; } catch { return []; }
  }).flatMap(({ id, text }) => SceneSockets.of(SceneScript.read(text, id).front.bound)
    .filter(s => s.id === 'asker').map(asker => ({ id, text, asker })));
  // Each who may be hired, as their line is written: what they are and say, and their calling.
  static hires(): { said: string; calling: string }[] {
    const kept = ['scenes/travellers', 'town/undertown', 'town/neighbours', 'town/notice', 'works/roadstation']
      .flatMap(f => readFileSync(`data/generation/${f}.kyrt`, 'utf8').split(/\n(?=--- | {2}Person )/));
    const people = kept.map(said => ({ said, calling: /Calling (\w+)\./.exec(said)?.[1] ?? '' })).filter(p => p.calling);
    const { callings } = JSON.parse(readFileSync('data/generation/scenes/travellers.json', 'utf8')) as
      { callings: Record<string, { class: string; brings: string }> };
    const fellows = JSON.parse(readFileSync('data/generation/scenes/fellows.json', 'utf8')) as
      { home: string[]; callings: Record<string, unknown> };
    return [...people, ...Object.entries(callings).map(([name, c]) => ({ calling: c.class,
      said: [c.brings, ...fellows.home, JSON.stringify(fellows.callings[name] ?? '')].join('\n') }))];
  }
  // The lines a country stages a favour by, with one or two who may be taken on, each of a calling.
  // Who asks it, once an hour with them has gone by, by the name the page gives them.
  static async asked(brick: string, callings: string[]): Promise<string> {
    const town = Said.bricks.find(b => b.id === brick)!.text.includes('green: the green');
    const t = await Tiny.start(`Place inn "the inn" is room. Place green "the green" is room outdoors.
  Passage door "the door" is path between inn and green taking 1 minute.
  ${callings.map((c, i) => `Person p${i} "${c} ${i}" at green { Role "a traveller". Ancestry human. Calling ${c}.
    Level 2. Peaceable. Pronouns he. }`).join('\n  ')}
  Company party "You" of 1 at green.
  Action take(actor: group, who: group) "Take {who} on" { Requires able(actor) and at(actor, green) and at(who, green)
      and distinct(actor, who) and not travelsWith(who, actor). Time 1 minute.
    Resolve enlist(who, actor). On success { Assert travelsWith(who, actor). Retract at(who, green). } }
  Stage favour "a favour" of ${brick} at ?here when travelsWith(?who, party) and at(party, ?here)
    and hasStopped(party) and mayAsk(?who) { asker bound to ?who.${town ? ' green bound to green.' : ''} }`,
    { horizon: ['bonds', 'conflict', 'inhabitants', 'belongings', 'care', 'probing'], unread: true });
    await t.play(...callings.map((c, i) => `Take ${c} ${i} on`), 'To the inn', 'Wait an hour', 'Wait an hour');
    return /[a-z]+ \d/i.exec(t.journey.latest.replace(/\[[^\]]*\]/g, ''))?.[0].toLowerCase() ?? 'nobody';
  }
}
describe('what is said by and of one who goes with the company', () => {
  it('is, in a favour, never what the rules say is not so of whoever asks it', async () => {
    const claims = Said.bricks.filter(b => b.asker.never).sort((a, b) => a.id.localeCompare(b.id));
    expect(claims.map(b => [b.id, b.asker.never])).toEqual([['left-wedding', 'vowed'], ['unread-letter', 'literate']]);
    for (const { id, asker } of claims) {
      for (const calling of Said.callings(asker.never!)) {
        expect([id, calling, await Said.asked(id, [calling])]).toEqual([id, calling, 'nobody']);
      }
      expect([id, await Said.asked(id, [Said.callings(asker.never!)[0]!, 'warrior'])]).toEqual([id, 'warrior 1']);
    }
  }, 60_000);
  it('is said as a claim by the front matter of every favour whose words make one', () => {
    expect(Said.bricks.length).toBeGreaterThan(8);
    for (const [word, words] of Object.entries(Said.denied)) {
      expect(Said.bricks.filter(b => words.test(b.text)).map(b => b.id))
        .toEqual(Said.bricks.filter(b => b.asker.never === word).map(b => b.id));
    }
  });
  it('is of a calling that bears it out, wherever anybody for hire says it', () => {
    const hires = Said.hires();
    expect(hires.length).toBeGreaterThan(30);
    for (const [word, words] of Object.entries(Said.claimed)) {
      const callings = Said.callings(word), claim = hires.filter(h => words.test(h.said));
      expect([word, claim.length > 1]).toEqual([word, true]);
      expect(claim.filter(h => !callings.includes(h.calling)).map(h => [word, h.calling, words.exec(h.said)![0]]))
        .toEqual([]);
    }
  });
});
