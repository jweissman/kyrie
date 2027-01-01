import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { MenuTree } from '../../src/frame/menu-tree';
import { RowDepths } from '../../src/frame/row-depths';
import { QuestionAsked } from '../../src/frame/question-asked';
import { FourWords } from '../../src/frame/four-words';
import type { Frame } from '../../src/creation/protocol';
import { Fold } from '../../src/presentation/fold';
import { Narrator } from '../../src/presentation/narrator';
import { ScreenModel } from '../../src/ui/screen-model';

// A row of the four titled by a question asks it (OR-2324, P1): "Ask Owain how many head came down" had only opened
// Owain's talk, which offered the same question again, gold, so that every led talk took two presses (a blind cold
// round on a phone, 7 December: seven times in 146 presses). Pressed, it asks: the talk opens with the question asked
// and its answer said, and the question is not offered again. The row is still the talk, the same in every client: the
// place's question (the terminal's, the runner's, the Spectrum's) and the four as the page draws them (FourWords) do
// one command and bear one mark; the session says the word once the talk is open (FourAsks).
// Setting-independent: a kitchen, a brother with two things to ask, on the kernel.
const kitchen = `
  Place kitchen "the kitchen" is room indoors.
  Company party "You" of 1 at kitchen.
  Person brother "Wat" at kitchen { Role "your brother". Ancestry human. Peaceable. Pronouns he. }
  Initially Assert kin(party, brother).
  Topic father with brother "Ask Wat about Father" when true {
    Says "'He took the cart to the fair at Brough,' says Wat.".
  }
  Topic cart with brother "Ask Wat about the cart" when true {
    Says "'It came back on its own,' says Wat.".
  }
  Goal false.`;
// The frame as the page's host tells it after a press (Tiny.perform), and the question asked of it.
const asked = (t: Tiny) => {
  const frame = { screen: t.screen, leaf: t.leaf } as Frame;
  return { frame, question: QuestionAsked.settle(t.session, frame) };
};
// A girl with a bow on the green, with something to tell and willing to come along: her talk is led for the asking
// to come (the awkward world's Wenna, test/support/hythe.ts).
const green = `
  Place green "the green" is room outdoors.
  Company party "You" of 1 at green.
  Person wenna "Wenna" at green { Role "a girl with a bow". Ancestry human. Peaceable. Pronouns she. }
  Entity mill_burned: fact "The mill at the ford burned in the spring.".
  Topic wenna_mill with wenna "Ask Wenna about the mill" when true once {
    Says "'Burned in the spring,' says Wenna. 'Nobody knows who lit it.'".
    On discuss { Assert knows(actor, mill_burned). }
  }
  Topic wenna_come with wenna "Ask Wenna whether she would come along" when true once {
    Says "'If you're going past the mill,' says Wenna, 'I'm coming.'".
    On discuss { Assert willing(wenna, actor). }
  }
  Goal false.`;
// Someone who looks the company over as it comes up, and has a question of her own for it.
const porch = `
  Place porch "the porch" is room outdoors.
  Company party "You" of 1 at porch.
  Person nell "Nell" at porch { Role "your aunt". Ancestry human. Peaceable. Pronouns she. }
  Relation looked(group).
  Rule nell_looks when addressed(nell, party) and not looked(party) says "Nell looks at your boots." {
    Assert looked(party).
  }
  Initially Assert kin(party, nell).
  Topic nell_weather with nell "Ask Nell about the weather" when true { Says "'Rain by dark,' says Nell.". }
  Topic nell_asks with nell "Nell asks what brings you up here" when addressed(nell, actor) once {
    Says "'What brings you up here?' Nell asks.".
  }
  Topic nell_herbs with nell "Say you have come for herbs" answering nell_asks when true {
    Says "'Then mind the holly,' says Nell.".
  }
  Topic nell_none with nell "Say you would rather not say" answering nell_asks when true {
    Says "'As you like,' says Nell.".
  }
  Goal false.`;
// Somebody the aim names, with one thing to be asked, too long for his row.
const quay = `
  Place quay "the quay" is room outdoors.
  Company party "You" of 1 at quay.
  Person captain "Captain Malvane" at quay { Role "a captain". Ancestry human. Peaceable. Pronouns he. }
  Relation freed(group).
  Topic captain_ship with captain "Ask Malvane what the old ship has to do with any of this" when true once {
    Says "'Ask the harbour-master,' says Malvane.".
  }
  Objective clamped when not freed(party) "Get {captain}'s clamp off your boat.".
  Goal freed(party).`;
describe('a row of the four titled by a question', () => {
  it('asks it at one press: the talk opens on its answer, and does not offer it again', async () => {
    const t = await Tiny.start(kitchen, { horizon: [] });
    const { frame, question } = asked(t), place = question.place!;
    const row = place.rows[0]!, title = place.depths?.[row.id]?.title;
    expect(title).toBe('Ask Wat about Father');
    // The page's four, drawn and done by the same choice as the place's question.
    const at = { glance: t.glance, screen: t.screen, menu: MenuTree.opened(MenuTree.of(frame), []) };
    const four = FourWords.offered(at)![0]!;
    expect([FourWords.named(at, four), FourWords.taken(at, four)?.command]).toEqual([title, row.command]);
    await t.perform(row.command!);
    const after = asked(t).question;
    expect(after.focus).toMatchObject({ kind: 'talk', with: 't__brother' });
    // Wat's answer, said in his talk.
    const said = after.talk!.lines.filter(l => l.kind === 'speech').map(l => l.text);
    expect(said.some(l => l.includes('He took the cart to the fair at Brough'))).toBe(true);
    // What the talk leads with is the next thing to ask, not the question just answered (asked again only further on).
    expect(after.talk!.rows[0]?.command).toBe('t__cart');
    // One press, two acts kept: the talk opened, then the question put in it; a replay plays them as kept.
    expect(t.session.transcript.steps.map(s => s.command)).toEqual(['talk_to(t__brother)', 't__father']);
  });
  // A question too long for its row leaves the row "Talk to Wat", which asks nothing the player has not (OR-12958:
  // "Talk to Hadrian" had opened on "You ask Hadrian what lies under the fallen stones"): it leads the talk, to be
  // asked there.
  it('is not asked by a row that says only whom it talks to', async () => {
    const long = 'Ask Wat what lies under the fallen stones by the yard gate';
    const t = await Tiny.start(kitchen.replace('Ask Wat about Father', long), { horizon: [] });
    const place = asked(t).question.place!, row = place.rows[0]!;
    expect(place.depths?.[row.id]?.title ?? row.label).toBe('Talk to your brother');
    await t.perform(row.command!);
    expect(t.session.transcript.steps.map(s => s.command)).toEqual(['talk_to(t__brother)']);
    expect(asked(t).question.talk!.rows[0]?.command).toBe('t__father');
  });
  // And the aim's gold goes on into the talk it led to, and stays on it till a word is said there: a greeting is none
  // (Tethys: the gold had led to Malvane's talk, to nothing in it, and nowhere after).
  it('leaves the aim\'s gold on the question in the talk, and on the talk until it is asked', async () => {
    const t = await Tiny.start(quay, { horizon: [] });
    const gold = (q: 'place' | 'talk') => {
      const { rows, marks } = asked(t).question[q]!;
      return rows.filter(r => (marks[r.id] ?? []).some(l => l.witnesses.some(w => w.aspects.includes('undertaking'))))
        .map(r => r.command);
    };
    await t.perform('follow:t__clamped');
    expect(gold('place')).toEqual(['talk_to(t__captain)']);
    await t.perform('talk_to(t__captain)');
    expect(t.session.transcript.steps.at(-1)?.command).toBe('talk_to(t__captain)');
    expect(gold('talk')).toEqual(['t__captain_ship']);
    await t.perform('take_leave(t__captain)');
    expect(gold('place')).toEqual(['talk_to(t__captain)']);
    // Asked, with nothing more of his that bears on it, it is led for no longer.
    await t.perform('talk_to(t__captain)');
    await t.perform('t__captain_ship');
    await t.perform('focus:place');
    expect(gold('place')).toEqual([]);
  });
  // Left unanswered, it is theirs still (OR-10821): remarked on as the company goes, and asked again as it comes back,
  // over the same answers, which had stood under a greeting that asked nothing.
  it('is asked again as the company comes back to one it never answered', async () => {
    const t = await Tiny.start(porch, { horizon: [] });
    const said = async (label: string) => {
      await t.perform(t.campaign.offered().find(a => a.name.startsWith(label))!.id);
      return (t.leaf.exchange?.lines ?? []).map(l => l.text).join(' ');
    };
    expect(await said('Talk to Nell')).toContain('‘What brings you up here?’ Nell asks.');
    expect(await said('Take your leave')).toMatch(/^‘(Keep it to yourself, then|Another time),’ says Nell/);
    expect(await said('Talk to Nell')).toMatch(/Nell.* ‘What brings you up here\?’$/);
    await said('Say you would rather not say');
    // Answered, it is not asked, and nothing is made of it.
    expect(await said('Take your leave')).not.toMatch(/Keep it to yourself|Another time|answer/);
    expect(await said('Talk to Nell')).not.toContain('What brings you up here');
  });
  // Nor remarked on as the company goes, where she has gone on to answer what it asked her (OR-12072).
  it('is let pass by one who has since answered the company, and asked again when it comes back', async () => {
    const t = await Tiny.start(porch, { horizon: [] });
    const said = async (label: string) => {
      await t.perform(t.campaign.offered().find(a => a.name.startsWith(label))!.id);
      return (t.leaf.exchange?.lines ?? []).map(l => l.text).join(' ');
    };
    await said('Talk to Nell');
    expect(await said('Ask Nell about the weather')).toContain('Rain by dark');
    expect(await said('Take your leave')).not.toMatch(/Keep it to yourself|Another time|answer/);
    expect(await said('Talk to Nell')).toMatch(/Nell.* ‘What brings you up here\?’$/);
  });
  // A question of two answers left a row for one thing more and the turn to the rest as a fifth (OR-10825): four at
  // most (DR-267), the answers and the turn, and what else can be said is on the pages after, without them. Its first
  // page says the first of them already, and the turn has what is left (OR-13406).
  it('keeps to four rows under a question of two answers, the rest a page on', async () => {
    const more = ['bread', 'road', 'dog'].map(x => `Topic nell_${x} with nell "Ask Nell about the ${x}" when true once {
      Says "'Ask me tomorrow,' says Nell.". }`).join('\n');
    const t = await Tiny.start(porch.replace('  Goal false.', `${more}\n  Goal false.`), { horizon: [] });
    await t.perform(t.campaign.offered().find(a => a.name.startsWith('Talk to Nell'))!.id);
    const talk = () => asked(t).question.talk!, labels = () => talk().rows.map(r => r.label);
    expect(labels()).toEqual(['Say you have come for herbs', 'Say you would rather not say', 'Ask about the weather',
      'Something else…']);
    const seen = new Set<string>(labels());
    for (let i = 1; i < 5; i++) {
      await t.session.command({ key: talk().rows.at(-1)!.command! });
      expect(labels().length).toBeLessThanOrEqual(4);
      labels().forEach(l => seen.add(l));
    }
    expect([...seen]).toEqual(expect.arrayContaining(['Ask about the bread', 'Ask about the road',
      'Ask about the dog', 'Say you have come for herbs']));
    // And her question is hers: never a row of the company's, to be asked again.
    expect([...seen].filter(l => l.startsWith('Nell asks'))).toEqual([]);
  });
  // The aim's gold led to her, and her talk had it nowhere: three answers of the company's to what she asks left the
  // page one row more, which another question took (the second expedition, 29 December: Finnan, gold, and no act of his
  // the gold's). It is on her page beside the answers, before any other colour.
  it('keeps the aim\'s question on the page beside the answers to theirs', async () => {
    const t = await Tiny.start(porch.replace('  Goal false.', `
      Entity well: fact "The well is dry.". Entity road: fact "The road is out.". Relation gone(group).
      ${['road', 'well'].map(x => `Topic nell_${x} with nell "Ask Nell about the ${x}" when not knows(actor, ${x}) once {
        Says "'Out,' says Nell.". On discuss { Assert knows(actor, ${x}). } }`).join('')}
      Topic nell_stones with nell "Say you are going up to the stones" answering nell_asks when true {
        Says "'Then keep to the ride,' says Nell.". }
      Objective water when not (knows(party, well) and knows(party, road)) "Find out about the well and the road.".
      Goal gone(party).`), { horizon: [], unread: true });
    await t.perform('follow:t__water');
    const place = asked(t).question.place!, row = place.rows[0]!;
    expect(place.depths?.[row.id]?.title).toBe('Ask Nell about the road');
    // Asked of the road from her row, she answers that; and spoken with again puts hers (OR-14094), with no leave to
    // take first: her talk is over while she keeps a question back (OR-14234).
    await t.perform(row.command!);
    await t.perform('talk_to(t__nell)');
    const { rows, marks } = asked(t).question.talk!;
    const gold = rows.slice(0, 4).filter(r => marks[r.id]?.some(l => l.witnesses.some(w => w.aspects.includes('undertaking'))));
    expect(gold.map(r => r.label)).toEqual(['Ask about the well']);
    expect([rows.slice(0, 4).filter(r => r.answer).length, t.glance.continuance?.kind]).toEqual([3, 'step']);
  });
  // One who speaks as the company comes up has opened the talk (OR-10832): the innkeeper of Riverview said "Work?" and
  // told of the notice, and then "Yes?", without hurry. Come back to later, she greets it as anyone does.
  it('has no greeting of the tables after what she says first', async () => {
    const speaks = porch.replace(/says "Nell looks at your boots\."/, `says "'Boots off,' says Nell." said by nell`)
      .replace(/ {2}Topic nell_asks[^]*?\n {2}}\n {2}Topic nell_herbs[^]*?\n {2}}\n {2}Topic nell_none[^]*?\n {2}}\n/, '');
    const t = await Tiny.start(speaks, { horizon: [] });
    const said = async (label: string) => {
      await t.perform(t.campaign.offered().find(a => a.name.startsWith(label))!.id);
      return t.leaf.exchange!.lines.map(l => l.text);
    };
    expect(await said('Talk to Nell')).toEqual(['‘Boots off,’ says Nell.']);
    await said('Take your leave');
    expect((await said('Talk to Nell')).join(' ')).toMatch(/Nell/);
  });
  // What bears a colour is on the page her own row's colour promised (test/thread-census: Finnan's two answers had put
  // his blue question a page on). The row left beside it is the next there is to say, and the rest waits with them, as
  // it had beside three answers (OR-13406: what was left was turned through a row at a time, six pages of it).
  it('keeps what bears a colour beside two answers, and the rest until she is answered', async () => {
    const more = `Entity well: fact "The well is dry.".
      Topic nell_bread with nell "Ask Nell about the bread" when true once { Says "'Ask me tomorrow,' says Nell.". }
      Topic nell_well with nell "Ask Nell about the well" when not knows(actor, well) once {
        Says "'Dry,' says Nell.". On discuss { Assert knows(actor, well). } }`;
    const t = await Tiny.start(porch.replace('  Goal false.', `${more}\n  Goal false.`), { horizon: [] });
    await t.perform(t.campaign.offered().find(a => a.name.startsWith('Talk to Nell'))!.id);
    const labels = () => asked(t).question.talk!.rows.map(r => r.label);
    expect(labels()).toEqual(['Say you have come for herbs', 'Say you would rather not say', 'Ask about the well',
      'Ask about the weather']);
    await t.perform(t.campaign.offered().find(a => a.name.startsWith('Say you would rather'))!.id);
    expect(labels()).toEqual(['Ask about the weather', 'Ask about the well', 'Ask about the bread']);
  });
  // The row is the talk, marked as the talk in every client: the page's four (Question.marks.led, which
  // GlanceStage.marked reads) and the place's question (the terminal's, the runner's) bear the one mark.
  it('bears the one mark on the page\'s four and the place\'s question, and asks at one press', async () => {
    const t = await Tiny.start(green, { horizon: [] });
    const { question } = asked(t), place = question.place!;
    const four = place.rows.findIndex(r => r.command === 'talk_to(t__wenna)');
    expect(four).toBeGreaterThanOrEqual(0);
    expect(four).toBeLessThan(place.promoted);
    const row = place.rows[four]!, choice = t.glance.offer!.primary[four]!.choice;
    expect(question.marks!.led[choice]).toEqual(place.marks[row.id]!);
    expect(Fold.mark(question.marks!.led[choice]!, true)).toEqual(Fold.mark(place.marks[row.id]!, true));
    await t.perform(row.command!);
    expect(t.session.transcript.steps.map(s => s.command)).toEqual(['talk_to(t__wenna)', 't__wenna_come']);
  });
});
describe('a row titled by a question, of one with a question of her own', () => {
  // One breath holds one turn of a talk (OR-14094). Somebody with a question of their own had put it as they were
  // greeted, so that the row called by the company's was answered and asked something in the same press (OR-10820). The
  // row is what it was, at the one press: what the company chose to ask is answered, and that alone; and when she is
  // next spoken with, by a row that is called her talk, she asks.
  it('is answered alone by one who has a question of her own, and hers is put when she is next spoken with', async () => {
    const t = await Tiny.start(porch, { horizon: [] }), titled = () => {
      const { rows, depths } = asked(t).question.place!, row = rows.find(r => r.command === 'talk_to(t__nell)')!;
      return depths?.[row.id]?.title ?? row.label;
    };
    expect(titled()).toBe('Ask Nell about the weather');
    const done = await t.session.command({ key: 'talk_to(t__nell)' }), telling = done.telling();
    expect(t.session.transcript.steps.map(s => s.command)).toEqual(['focus:talk:t__nell', 't__nell_weather']);
    const screen = ScreenModel.of(t.session.framed(done));
    const leaf = Narrator.leaf(t.campaign, screen, telling.told('Ask Nell about the weather'));
    // The terminal and the runner tell the exchange; the page, the talk's lines with the company's own among them.
    expect(leaf.exchange!.lines.map(l => l.text)).toEqual(['‘Rain by dark,’ says Nell.', 'Nell looks at your boots.']);
    const talk = QuestionAsked.settle(t.session, { screen, leaf } as Frame).talk!;
    expect(talk.lines.map(l => `${l.kind}: ${l.text}`)).toEqual(['you: You ask Nell about the weather.',
      'speech: ‘Rain by dark,’ says Nell.', 'event: Nell looks at your boots.']);
    expect(talk.rows.some(r => r.answer)).toBe(false);
    // And the Story keeps it as it was told.
    const kept = telling.entry({ id: 1, said: 'Ask Nell about the weather', move: false }).lines.join(' ');
    expect(kept).toMatch(/Rain by dark.*boots/);
    // Her page's first row is to talk to her, who has something to ask (OR-14234); and the place's, left for it.
    expect(talk.rows[0]).toMatchObject({ label: 'Talk to your aunt', command: 'talk_to(t__nell)' });
    await t.perform('focus:place');
    expect(titled()).toBe('Talk to your aunt');
    await t.perform('talk_to(t__nell)');
    expect(t.leaf.exchange!.lines.at(-1)!.text).toBe('‘What brings you up here?’ Nell asks.');
    expect(asked(t.look()).question.talk!.rows.map(r => r.label).slice(0, 2)).toEqual(['Say you have come for herbs',
      'Say you would rather not say']);
  });
});
// Put off to a page past the four, to give the turn to it a place there: a town's hired man had been "Talk to Piers
// Tolley" there, a press further from his question (test/bounty-lead).
describe('a row led for a question, on a page past the four', () => {
  it('is called by its question, and asks it', async () => {
    const t = await Tiny.start(kitchen, { horizon: [] }), { frame, question } = asked(t), place = question.place!;
    const led = place.rows[0]!, row = { ...led, asks: undefined } as unknown as typeof led;
    const past = RowDepths.placed(frame, { ...place, rows: [row], promoted: 0, page: { at: 1, of: 2 } },
      MenuTree.opened(MenuTree.of(frame), []));
    expect([past.depths![led.id]!.title, past.rows[0]!.asks]).toEqual(['Ask Wat about Father', led.asks]);
  });
});
