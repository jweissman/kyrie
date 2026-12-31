import { describe, expect, it } from 'bun:test';
import { Runner, type Said } from '../../src/cli/runner';
import { RunnerOffer } from '../../src/cli/runner-offer';
import { Tiny } from '../support/tiny';

// Each probe on the kernel and the packages it reads (OR-407).
const start: typeof Tiny.start = (kyr, options = {}) => Tiny.start(kyr, { horizon: ['belongings', 'services'], ...options });

// A row says what it does (cold play 2, CL-05: "Talk to the factor" had sold the crown): a talk is offered only by an
// act that talks, and what an opener is led for is called by its own words. A buyer of what the company carries, and
// someone to talk to beside him: whatever the offer leads with, no "Talk to …" does anything but talk. The factor
// buys the crown lying in the yard, and an aim leads to the sale once it is carried: the yard had no buyer and nothing
// to sell, so no row could ever have been a sale (the sprint audit, 19 November: the sale half vacuous).
const yard = `
  Place yard "the yard" is room outdoors.
  Company party "You" of 1 at yard.
  Kind crown_kind "a bronze crown" is gear worth 30 weighing 1 described "A dented crown of bronze.".
  Item crown "the bronze crown" is crown_kind at yard.
  Person factor "the factor" at yard { Role "the company's factor". Ancestry human. Peaceable. Pronouns he.
    Buys crown_kind for 20 coin. }
  Person wat "Wat" at yard { Role "a carter". Ancestry human. Peaceable. Pronouns he. }
  Topic weather with wat "Ask Wat about the weather" when true { Says "'Rain by noon,' says Wat.". }
  Objective selling when carries(party, crown) toward factor "The factor buys crowns. Sell him this one.".
  Goal false.`;
const said = (x: Said | { error: string }): Said => { if ('error' in x) { throw new Error(x.error); } return x; };
const rows = (s: Said) => [...s.offer.primary, ...s.offer.rest, ...s.offer.primary.flatMap(o => o.opens ?? [])];
const sale = 'sell(t__crown,t__factor)';
// The crown taken, the factor not yet met: his row, which is for the sale, and Trade within his talk, open on the side
// the sale is on (the owner, 24 December, DR-405: "you should be brought into trade on the side appropriate to the
// deal"; until then, with nothing else to say to him, his row at the place had been the sale itself).
async function sold(): Promise<{ r: Runner; row: { id: string; label: string } }> {
  const r = new Runner((await start(yard)).session);
  const take = rows(r.said()).find(x => RunnerOffer.act(x).startsWith('take_item(t__crown,'));
  expect(take).toBeDefined();
  said(await r.ask(JSON.stringify({ act: take!.id })));
  const him = r.said().offer.primary.find(o => RunnerOffer.act(o).startsWith('talk_to(t__factor)'));
  expect(him).toMatchObject({ label: 'Talk to the factor', aspects: ['payoff'] });
  expect(him!.witnessed).toContain(sale);
  const talk = said(await r.ask(JSON.stringify({ act: him!.id })));
  const trade = rows(talk).find(o => o.label === 'Trade');
  expect(trade).toMatchObject({ does: 'focus:trade:sell', aspects: ['payoff'] });
  const row = rows(said(await r.ask(JSON.stringify({ act: trade!.id })))).find(o => RunnerOffer.act(o) === sale);
  expect(row).toBeDefined();
  return { r, row: row! };
}

describe('a row says what it does', () => {
  it('offers a talk only by an act that talks', async () => {
    const t = await start(yard), r = new Runner(t.session);
    for (let i = 0; i < 4; i++) {
      const turn = r.said(), all = [...turn.offer.primary, ...turn.offer.rest];
      // Or opens onto what can be said to them, doing nothing of its own (TB-12).
      expect(all.filter(o => /^Talk to /.test(o.label) && !/^talk_to\(/.test(RunnerOffer.act(o)) && !o.opens)
        .map(o => `${o.label} = ${o.id}`)).toEqual([]);
      const next = all.find(o => o.type === 'talk') ?? all[0];
      if (!next) { break; }
      said(await r.ask(JSON.stringify({ act: next.id })));
    }
  });
  // And whoever has something to say can be turned to, and all they have be asked: in the oubliette an act of
  // Wenna's led the page, and the rest of her questions were out of the runner's reach (OR-7917).
  it('offers a talk with everybody who has something to say, and in it all they have', async () => {
    const led = yard.replace(/says Wat\."\./, '$& On discuss { Assert knows(party, rain). }')
      .replace('Goal false.', `Entity rain: fact "It will rain by noon.".
        Topic mill with wat "Ask Wat about the mill" when true { Says "'It has no stone,' says Wat.". }
        Topic trade with factor "Ask the factor about the trade" when true { Says "'Slow,' says the factor.". }
        Objective dry when not knows(party, rain) until knows(party, rain) "Hear if it will rain.".`);
    const r = new Runner((await start(led)).follow('dry').session), first = r.said();
    expect(first.offer.primary[0]).toMatchObject({ id: 't__wat#talk', does: 't__weather' });
    expect(rows(first).map(o => o.id)).toContain('t__factor#talk');
    const his = said(await r.ask(JSON.stringify({ act: 't__wat#talk' })));
    expect(rows(his).map(o => RunnerOffer.act(o))).toContain('t__mill');
  });
  // The row that sells says the sale, and doing it sells: the purse up by the factor's price, the crown gone. Called by
  // the opener's words alone ("Talk to the factor"), it would fail here.
  it('calls a sale by the sale\'s words', async () => {
    const led = await sold();
    expect(led.row.label).toBe('Sell the bronze crown to the factor');
    const before = led.r.said().purse!.coin, after = said(await led.r.ask(JSON.stringify({ act: led.row.id })));
    expect(after.purse!.coin - before).toBe(20);
    expect(rows(after).some(o => o.id.includes('t__crown'))).toBe(false);
  });
});
