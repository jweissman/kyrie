import { Narration } from '../../src/presentation/narration';
import { RuleWords } from '../../src/narrative/rule-words';
import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tiny } from '../support/tiny';
import { Told } from '../../web/reader/stage/told';
import { News } from '../../web/reader/news';
import type { Frame } from '../../src/creation/protocol';
import { PlayerView } from '../../src/presentation/player-view';

// Each probe on the kernel and the packages it reads (OR-407).
const start: typeof Tiny.start = (kyr, options = {}) => Tiny.start(kyr, { horizon: [], ...options });

// What came of an act is told to the page as what it is, by the narrator that wrote it (AR-05): a roll as its die and
// the face it needed (ExchangeLine.roll), what was learned as learned (Exchange.noted, by kind), so that the page reads
// those fields and never the words. A plea at a gate, failed and then made, and what it teaches.
const yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Person wat "Wat" at yard { Role "the gatekeeper". Ancestry human. Peaceable. Pronouns he. }
  Company party "You" of 1 at yard.
  Relation opened(group).
  Entity bar: fact "The gate's bar is only a peg and a rope.".
  Action plead(actor: group, keeper: group, site: place) "Plead with {keeper} to open the gate" {
    Requires able(actor) and at(actor, site) and at(keeper, site) and distinct(actor, keeper) and not opened(keeper).
    Resolve check(actor, persuasion, dc_hard).
    On success { Assert opened(keeper). Assert knows(actor, bar). }
    Result "{keeper} grumbles, and lifts the bar.".
    Otherwise "{keeper} will not hear of it.".
  }`;
const party = [{ name: 'Aud', raceId: 'human' as const, classId: 'warrior' as const }];
// The plea, as the page sends it, told as the page tells it.
class Gate {
  static async plead(outcome: 'pass' | 'fail'): Promise<Tiny> {
    const t = await start(yard, { party });
    t.journey.roll(outcome);
    return t.perform(PlayerView.choices(t.campaign).find(r => /^Plead with Wat/.test(r.choice.name))!.choice.id);
  }
}

describe('what came of an act, typed', () => {
  it('binds identical warnings to the person whose warning the rule used', async () => {
    const t = await start(`
      Place gate "the gate" is room at 0, 0.
      Company party "You" of 1 at gate.
      Person nell "Nell" at gate { Role "keeper". Ancestry human. Peaceable.
        Warns "'Hold!' is cut in the stone.", "'Wait!'" said by nell. }
      Person robin "Robin" at gate { Role "porter". Ancestry human. Peaceable.
        Warns "'Hold!' is cut in the stone.", "'Wait!'" said by robin. }
      Relation rang(group).
      Action ring(actor: group) "Ring" { Requires true. On success { Assert rang(actor). } }
      Rule echo when rang(party) and warning(nell, ?w) says "{?w}" { Retract rang(party). }
    `, { horizon: ['inhabitants'] });
    await t.perform('t__ring');
    const heard = RuleWords.said(t.campaign.history.at(-1)!).filter(p => p.id.startsWith('t__echo@'));
    const [, lines] = RuleWords.parted(t.campaign.module, JSON.parse(JSON.stringify(heard)));
    expect(lines).toMatchObject([
      { kind: 'event', text: "'Hold!' is cut in the stone." },
      { kind: 'speech', text: "'Wait!'", by: 'Nell' },
    ]);
    expect(lines[0]).not.toHaveProperty('by');
  });
  it('carries the speaker of a rule through installation and a change of words', async () => {
    const t = await Tiny.start(`
      Place gate "the gate" is room at 0, 0.
      Company party "You" of 1 at gate.
      Person nell "Nell" at gate { Role "keeper". Ancestry human. Peaceable. }
      Relation rang(group).
      Action ring(actor: group) "Ring" { Requires true. On success { Assert rang(actor). } }
      Rule echo heard at gate when rang(party) says "Wait." said by nell again "Come in." { Retract rang(party). }
    `, { horizon: [] });
    for (const text of ['Wait.', 'Come in.']) {
      await t.perform('t__ring');
      const heard = RuleWords.said(t.campaign.history.at(-1)!).filter(p => p.id === 't__echo');
      const [, lines] = RuleWords.parted(t.campaign.module, JSON.parse(JSON.stringify(heard)));
      expect(lines).toMatchObject([{ kind: 'speech', by: 'Nell', text }]);
    }
  });
  it('keeps each event speaker even when words coincide and the stage direction quotes a sign', async () => {
    const t = await Tiny.start(`
      Place gate "the gate" is room at 0, 0.
      Company party "You" of 1 at gate.
      Person nell "Nell" at gate { Role "keeper". Ancestry human. Peaceable. }
      Person robin "Robin" at gate { Role "porter". Ancestry human. Peaceable. }
      Relation rang(group).
      Action ring(actor: group) "Ring" { Requires true. On success { Assert rang(actor). } }
      Event echo at gate when rang(party) "Wait." said by nell, "'Hold!' is cut in the gate.", "Wait." said by robin.
    `, { horizon: [] });
    await t.perform('t__ring');
    const heard = RuleWords.said(t.campaign.history.at(-1)!).filter(p => p.id === 't__echo');
    expect(heard.map(p => p.text)).toEqual(["Wait. 'Hold!' is cut in the gate. Wait."]);
    const [, lines] = RuleWords.parted(t.campaign.module, JSON.parse(JSON.stringify(heard)));
    expect(Narration.once([...lines, ...lines])).toEqual(lines);
    expect(lines.map(l => l.utterance)).toEqual(['t__echo#0', 't__echo#1', 't__echo#2']);
    expect(lines).toMatchObject([
      { source: 'rule:t__echo', kind: 'speech', text: 'Wait.', by: 'Nell' },
      { source: 'rule:t__echo', kind: 'event', text: "'Hold!' is cut in the gate." },
      { source: 'rule:t__echo', kind: 'speech', text: 'Wait.', by: 'Robin' },
    ]);
    expect(lines[1]).not.toHaveProperty('by');
  });
  it('gives a roll its die and need, and the page draws the die from them', async () => {
    const t = await Gate.plead('fail');
    const roll = t.leaf.exchange!.lines.find(l => l.kind === 'roll');
    expect(roll?.roll).toMatchObject({ who: 'Aud', what: 'persuasion', kind: 'check', made: false });
    const html = renderToStaticMarkup(createElement(Told.Happened, { exchange: t.leaf.exchange!, looked: true }));
    expect(html).toContain('class="roll throw missed"');
    // Words alone are not a roll: the same exchange with its fields gone draws the sentence, not the die.
    const bare = { ...t.leaf.exchange!, lines: t.leaf.exchange!.lines.map(l => ({ text: l.text, kind: l.kind })) };
    expect(renderToStaticMarkup(createElement(Told.Happened, { exchange: bare, looked: true })))
      .not.toContain('roll throw');
  });
  it('gives what was learned its kind, and the Book its label from it', async () => {
    const t = await Gate.plead('pass');
    const noted = t.leaf.exchange!.noted ?? [];
    expect(noted.filter(n => n.kind === 'learned').map(n => n.text)).toEqual([expect.stringMatching(/peg and a rope/)]);
    // The terminal's words for it are the narration's still.
    expect(t.leaf.exchange!.notes).toContain(`Noted: ${noted.find(n => n.kind === 'learned')!.text}`);
    const news = News.of({ leaf: t.leaf } as unknown as Frame);
    expect(news.find(i => /peg and a rope/.test(i.text))).toMatchObject({ label: 'You know now' });
  });
});
