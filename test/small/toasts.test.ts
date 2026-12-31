import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { ToldWalk } from '../support/told-walk';
import { ToldContract } from '../support/told-contract';
import { Travel } from '../../src/session/travel';
import { TerminalScene } from '../../src/cli/terminal-scene';
import { Runner } from '../../src/cli/runner';
import { JourneyLeg } from '../../src/record/journey-leg';
import { PlayerFrame } from '../../src/presentation/player-frame';
import { ToastWords } from '../../src/presentation/toast-words';
import { Toasts, type Toast } from '../../src/presentation/toasts';
import type { Leaf } from '../../src/presentation/narrator';
import type { CampaignEvent } from '../../src/record/command-event';
import type { ActConsequence } from '../../src/record/act-consequence';
import type { Frame } from '../../src/creation/protocol';
import { ToastLine } from '../../web/reader/stage/toast-line';
import { ZxPlay } from '../../web/reader/spectrum/zx-play';
import { ZxTold } from '../../web/reader/spectrum/zx-told';

// What an act came to, reported apart from the story (OR-9681, OR-10396; DR-320): derived once, from the command's
// closed result, for every client; merged by kind; never what a line drawn told already; and drawn in a line kept for
// it, so that no row moves.
const party = [{ name: 'Tam', raceId: 'human', classId: 'warrior' }];
const market = `
  Place green "the green" is room outdoors.
  Place lane "the lane" is room outdoors.
  Place mill "the mill" is room outdoors.
  Passage gate "the gate" is path between green and lane taking 1 hour.
  Passage track "the track" is path between lane and mill taking 1 hour.
  Company party "You" of 1 at green.
  Initially Set quantity(party, gold) to 10. Initially Set quantity(party, rations) to 3.
  Kind bone_comb "a bone comb" is treasure worth 2 weighing 1.
  Entity seam: fact "The seam runs under the mill.".
  Person ama "Ama" at green { Role "a carter". Peaceable. Pronouns she. }
  Topic wage with ama "Ask Ama for your wage" when true once {
    Says "'Here,' says Ama.". On discuss { Increase quantity(actor, gold) by 14. Increase quantity(actor, rations) by 2. }
  }
  Topic comb with ama "Ask Ama what she found" when true once { Says "'Have it,' says Ama.". On discuss { Give bone_comb to actor. } }
  Topic word with ama "Ask Ama about the seam" when true once { Says "'Under the mill.'". On discuss { Assert knows(actor, seam). } }
  Topic toll with ama "Pay Ama the toll" when true once { Says "'Go on, then.'". On discuss { Decrease quantity(actor, gold) by 3. } }
  Action plead(actor: group) "Plead with the carter" { Requires at(actor, green). Resolve check(actor, persuasion, dc_fair) once. }
  Action argue(actor: group, taker: member) "Argue the toll down with the carter" {
    Requires at(actor, green) and memberOf(taker, actor). Resolve check(actor, persuasion, dc_fair) once.
  }
  Observe scene at green when true "Grass, and a pump.".
  Goal false.`;
const start = () => Tiny.start(market, { horizon: ['belongings', 'needs'], party });
const ask = async (t: Tiny, topic: string) => {
  const offered = (id: string) => t.campaign.offered().find(o => o.id.startsWith(id))?.id;
  if (!offered(`t__${topic}`)) { await t.perform(offered('talk_to(party,t__ama')!); }
  const walk = new ToldWalk(t.journey);
  await walk.turn(() => t.perform(offered(`t__${topic}`)!), topic);
  expect(walk.breaches).toEqual([]);
  return t;
};
const said = (leaf: Leaf) => (leaf.toasts ?? []).map(x => `${x.id}: ${x.text}`);
// A result of the kinds named, as a command closes it, told of a leaf with no line drawn for any.
const part = (consequences: ActConsequence[], more: Partial<CampaignEvent> = {}) => ({ action: 'deed(party)',
  result: 'success', elapsed: 1, changes: [], combat: [], consequences, ...more }) as CampaignEvent;
const view = (ids: string[], history: CampaignEvent[] = []) => ({ readout: { partyIds: ids }, history,
  operator: () => undefined, changed: () => ({ relations: new Set(), measures: new Set(), changes: [] }), module: { entities: [{ id: 'cyril_body', creatureId: 'cyril', name: 'Cyril, a fool' }] } }) as unknown as
  Parameters<typeof Toasts.of>[0];
const asked = (said: string) => ({ exchange: { said, lines: [], notes: [], tone: 'act' } }) as unknown as Partial<Leaf>;
const of = (event: CampaignEvent, ids = ['tam'], leaf: Partial<Leaf> = {}) => Toasts.of(view(ids), event, leaf as Leaf)
  .map(x => `${x.id}: ${x.text}`);
const engine = { handled: 'told' as const };

describe('what an act came to', () => {
  it('is its coin and its goods, each a sum, where the telling has none', async () => {
    const t = await ask(await start(), 'wage');
    expect(said(t.leaf)).toEqual(['coin: You are given 14 coin (24 now)', 'goods:rations: You gain 2 rations (5 now)']);
  });
  it('is no thing the telling\'s own line said', async () => {
    const t = await ask(await start(), 'comb');
    expect(t.leaf.exchange?.lines.map(l => l.text)).toContain('You take a bone comb.');
    expect(said(t.leaf)).toEqual([]);
  });
  // The owner, 25 December (OR-11371): "Either say what we learned or omit the message".
  it('is what was learned, in its own words, and never that something was noted', () => {
    const note: ActConsequence = { kind: 'learned', who: 'party', what: 'seam', handled: 'covered', witness: 'note:seam' };
    const told = (...texts: string[]) => of(part([note]), ['tam'], { exchange: { lines: [], notes: [], tone: 'act',
      noted: texts.map(text => ({ kind: 'learned', text })) } } as unknown as Partial<Leaf>);
    expect(told('The seam runs under the mill')).toEqual(['noted: In the Book: The seam runs under the mill']);
    expect(told('Stonemound: a long mound in Oakwood')).toEqual(['noted: You learn of Stonemound, a long mound in Oakwood']);
    expect(told('The way into Sennet: somewhere to set out for now')).toEqual(['noted: You learn the way into Sennet']);
    // Too long to be read before it fades, or cut short: the next one that is neither, or nothing. A deed of the
    // company's own is no thing it learned, and is said to be in the Book as any fact is.
    const long = `The road ${'and the road '.repeat(8)}goes on`, deed = 'On the way in you got a wheel out of the ditch';
    expect(told(long, 'The road goes…', 'The mill is shut')).toEqual(['noted: In the Book: The mill is shut']);
    expect(told(long, deed)).toEqual([`noted: In the Book: ${deed}`]);
    expect(told(long)).toEqual([]);
    expect(told()).toEqual([]);
  });
  it('is nothing learned where a speaker has just said it', async () => {
    const t = await ask(await start(), 'word');
    expect(t.leaf.exchange?.lines.some(l => l.kind === 'speech')).toBe(true);
    expect(said(t.leaf)).toEqual([]);
  });
  // The row's own acceptance: each told once, from the result alone, whether by its toast or by the telling's line.
  it('is said once an act over one walk: coin spent, a check rolled, a fact learnt, a thing taken', async () => {
    const t = await start(), told: string[][] = [];
    for (const topic of ['toll', 'word', 'comb']) { told.push(said((await ask(t, topic)).leaf)); }
    await t.perform('t__plead');
    told.push(said(t.leaf).map(x => x.replace(/(made|missed), (\w+) [\d]+ against [\d]+$/, 'came, $2 N against N')));
    expect(told).toEqual([['coin: You pay 3 coin (7 left)'], [], [],
      ['check:0:0:persuasion: Plead with the carter: came, persuasion N against N']]);
  });
  // "Tell Mistress Pratt that the ring was pawned … not the lord's (Joan): missed", told to Joan by herself.
  it('names nobody the row of what was tried does not', async () => {
    const t = await start(), id = t.campaign.offered().find(o => o.id.startsWith('t__argue('))!.id;
    const row = PlayerFrame.of(t.campaign).rows.find(r => r.action.id === id)?.choice.name;
    await t.perform(id);
    const [check] = (t.leaf.toasts ?? []).filter(x => x.kind === 'check');
    expect(row).toStartWith('Argue the toll down with the carter · ');
    expect(check?.text).toStartWith('Argue the toll down with the carter: ');
  });
  it('is each kind, by what the result has of it', () => {
    expect(of(part([
      { kind: 'spent', of: 'gold', name: 'coin', quantity: 6, left: 4, ...engine },
      { kind: 'acquired', item: 'lamp', name: 'a lantern', by: 'tam', owner: 'Tam', ...engine },
      { kind: 'experience', who: 'tam', name: 'Tam', amount: 22, left: 30, handled: 'covered',
        witness: 'fight:gain:tam:experience' },
      { kind: 'level', who: 'tam', name: 'Tam', level: 2, ...engine },
      { kind: 'condition', who: 'tam', name: 'Tam', condition: 'poisoned', gained: false, ...engine },
      { kind: 'health', who: 'tam', name: 'Tam', amount: -3, left: 5, most: 8, handled: 'covered', witness: 'act:deed' },
      { kind: 'joined', who: 'ama', name: 'Ama', ...engine }, { kind: 'parted', who: 'bryn', name: 'Bryn', ...engine }],
    { combat: [{ type: 'gain', turn: 0, actor: 'tam', detail: 'experience: found Ironkeep', had: 'found Ironkeep' },
      { type: 'check', turn: 0, actor: 'tam', skill: 'persuasion', rolled: 22, die: 20, difficulty: 13,
        success: true }] } as Partial<CampaignEvent>), ['tam'], asked('Haggle with Ama · likely · one try')))
      .toEqual(['coin: You pay 6 coin for a lantern', 'experience: You gain 22 experience: found Ironkeep',
        'level:tam: You reach level 2', 'condition:tam:poisoned: The poison passes out of you',
        'health:tam: You lose 3 hit points (hurt now)', 'joined:ama: Ama joins the company',
        'parted:bryn: Bryn leaves the company',
        'check:0:1:persuasion: Haggle with Ama: made, persuasion 22 against 13']);
  });
  it('says whose a check was where the one who plays is not alone (OR-13465)', () => {
    const over = { combat: [{ type: 'check', turn: 0, actor: 'tam', skill: 'perception', rolled: 7, die: 3, difficulty: 12,
      success: false }] } as Partial<CampaignEvent>;
    expect([['tam'], ['tam', 'ama']].flatMap(ids => of(part([], over), ids, asked('Go over the wall with Ama · likely'))))
      .toEqual(['check:0:0:perception: Go over the wall with Ama: missed, perception 7 against 12',
        'check:0:0:perception: Go over the wall with Ama: missed, your perception 7 against 12']);
  });
  // A coin for a pallet at the shrine, and what a friend gave in the morning: "−1 coin for a dagger" (OR-12446).
  it('never says a bed\'s coin was paid for what the night brought besides', () => {
    const night = [{ kind: 'spent', of: 'gold', name: 'coin', quantity: 1, left: 5, ...engine },
      { kind: 'acquired', item: 'tooth', name: 'a dagger', by: 'tam', owner: 'Tam', ...engine }] as ActConsequence[];
    const slept = part(night, { action: 'take_lodging(party,hadrian,pallet,shrine)' } as Partial<CampaignEvent>);
    expect(of(slept)).toEqual(['coin: You pay 1 coin (5 left)', 'thing:acquired: You take a dagger']);
    expect(of(part(night))).toEqual(['coin: You pay 1 coin for a dagger']);
  });
  // The owner, 28 December (OR-13302): "always 'You [find/earn/gain/etc] 10 gold'".
  it('says how coin came: found, earned, given or gained, and never by a sign', () => {
    const got: ActConsequence = { kind: 'acquired', of: 'gold', name: 'coin', quantity: 10, left: 21, ...engine };
    const by = (act: object, more: Partial<CampaignEvent> = {}) => Toasts.of({ ...view(['tam']),
      operator: () => ({ name: 'Search the sacks', ...act }) } as never, part([got], more), {} as Leaf).map(x => x.text);
    const over = [{ type: 'gain', turn: 0, actor: 'tam', detail: '', seen: 'the mill' }] as CampaignEvent['combat'];
    expect(by({ searchPlace: 'cellar' })).toEqual(['You find 10 coin (21 now)']);
    expect(by({ topic: true })).toEqual(['You are given 10 coin (21 now)']);
    expect(by({ topic: true }, { combat: over })).toEqual(['You earn 10 coin (21 now)']);
    expect(by({})).toEqual(['You gain 10 coin (21 now)']);
    const unlike = [{ name: 'You', n: -3 }, { name: 'Wren', n: 2 }];
    expect((['mana', 'experience'] as const).map(kind => ToastWords.grown(kind, unlike, false)))
      .toEqual(['You spend 3 mana, Wren regains 2', 'You lose 3 experience, Wren gains 2']);
  });
  // "Insight 14 against 4, missed", of no contest named (the owner, 25 December).
  it('is no roll that nothing says the act of, and is another\'s by their name', () => {
    const check = (actor: string) => part([], { combat: [{ type: 'check', turn: 0, actor, skill: 'insight', rolled: 14,
      die: 9, difficulty: 16, success: false }] } as Partial<CampaignEvent>);
    expect(of(check('tam'))).toEqual([]);
    expect(of(check('cyril'), ['tam', 'cyril'], asked('Play the trick straight · Cyril tries it')))
      .toEqual(['check:0:0:insight: Play the trick straight: missed, Cyril\'s insight 14 against 16']);
  });
  it('is one of each kind: things alike counted, experience alike said once, unlike by whom', () => {
    const comb = (n: number): ActConsequence => ({ kind: 'spent', item: `comb${n}`, name: 'a bone comb', by: 'tam',
      owner: 'Tam', ...engine });
    const xp = (who: string, amount: number): ActConsequence => ({ kind: 'experience', who, name: who.toUpperCase(),
      amount, left: 90, handled: 'covered', witness: `fight:gain:${who}:experience` });
    expect(of(part([comb(1), comb(2), xp('a', 22), xp('b', 22)]), ['a', 'b']))
      .toEqual(['thing:spent: You give up two bone combs', 'experience: You each gain 22 experience']);
    expect(of(part([xp('a', 50), xp('b', 55)]), ['a', 'b'])).toEqual(['experience: You gain 50 experience, B 55']);
  });
  // What came and went alike comes to nothing in the purse, and is still said: each has the toast for its witness.
  it('is what was got and paid alike, said as that and carried', () => {
    const coin = (kind: 'acquired' | 'spent', quantity: number): ActConsequence => ({ kind, of: 'gold', name: 'coin',
      quantity, left: 10, ...engine });
    const ration = (kind: 'acquired' | 'spent'): ActConsequence => ({ kind, of: 'rations', name: 'ration', quantity: 1,
      left: 3, ...engine });
    const mana = (amount: number): ActConsequence => ({ kind: 'mana', who: 'tam', name: 'Tam', amount, left: 5,
      ...engine });
    const all = [coin('acquired', 14), coin('spent', 6), coin('spent', 8), ration('acquired'), ration('spent'),
      mana(-3), mana(3)], event = part(all);
    expect(of(event)).toEqual(['coin: You gain 14 coin, and pay it all away',
      'goods:rations: You gain 1 ration, and spend it', 'mana: You spend 3 mana and regain it']);
    expect(Toasts.of(view(['tam']), event, {} as Leaf).flatMap(x => x.of)).toEqual(all);
    // Over a journey's legs, the same.
    const legs = [part([coin('acquired', 14)]), JourneyLeg.mark(part([coin('spent', 14)]))];
    expect(Toasts.of(view(['tam'], legs), legs[1]!, {} as Leaf).map(x => x.text)).toEqual(['You gain 14 coin, and pay it all away']);
  });
  // Hungry, a company eats one of the three it has just bought: it had been told that it paid for two (OR-14046).
  it('is what was bought, however many of it went again in the same act, and what went', () => {
    const coin = { of: 'gold', name: 'coin' }, ration = { of: 'rations', name: 'ration' };
    const all: ActConsequence[] = [{ kind: 'spent', ...coin, quantity: 6, left: 116, ...engine },
      { kind: 'acquired', ...ration, quantity: 3, left: 3, ...engine },
      { kind: 'spent', ...ration, quantity: 1, left: 2, ...engine }], event = part(all);
    expect(of(event)).toEqual(['coin: You pay 6 coin for three rations', 'goods:rations: You spend 1 ration (2 left)']);
    expect(Toasts.of(view(['tam']), event, {} as Leaf).flatMap(x => x.of)).toEqual(all);
  });
  it('is nothing a line drawn carries, and is what one held for a look, or an update, carries', () => {
    const c: ActConsequence = { kind: 'joined', who: 'ama', name: 'Ama', ...engine };
    const exchange = (l: object) => ({ exchange: { lines: [{ text: 'Ama joins you.', kind: 'event', consequences: [c],
      ...l }], notes: [], tone: 'act' } }) as unknown as Partial<Leaf>;
    expect(of(part([c]), ['tam'], exchange({}))).toEqual([]);
    expect(of(part([c]), ['tam'], exchange({ update: true }))).toEqual(['joined:ama: Ama joins the company']);
    expect(of(part([c]), ['tam'], { ...exchange({}), glanced: { situation: [], presence: [], held: [],
      unsaid: ['Ama joins you.'] } })).toEqual(['joined:ama: Ama joins the company']);
  });
  // The telling's contract reads a toast drawn as the word of what it carries, and an update of the log's as none.
  it('is what the contract holds an update to: coin in the log alone is untold', async () => {
    const t = await ask(await start(), 'wage'), event = t.campaign.history.at(-1)!, lines = t.leaf.exchange!.lines;
    const untold = (toasts: Toast[]) => ToldContract.untold(t.campaign, event, { lines, observed: [], noted: new Set(),
      toasts }).map(b => b.change);
    expect(untold(t.leaf.toasts!)).toEqual([]);
    expect(untold([])).toHaveLength(2);
  });
  // A journey is one act of the player's: what each leg did is counted, whichever client carried it.
  it('is all of a journey\'s legs', async () => {
    const t = await start(), c = t.campaign;
    await t.play('the lane', 'the mill', 'the lane', 'the green');
    c.commitWorld(c.world.apply([{ kind: 'set', call: ModuleWriter.call('nextMeal', 'party'),
      value: ModuleWriter.number(c.world.number(ModuleWriter.call('watch', 'clock')) + 2) }]));
    const from = c.history.length;
    await t.session.command({ key: 'travel:t__mill', quiet: true, unsealed: true });
    expect(c.history.length - from).toBe(2);
    expect(c.history[from]!.consequences?.some(o => 'of' in o && o.of === 'rations')).toBe(true);
    // Told by its last leg alone (the page's one line of it), it is said; told with what its legs brought (the
    // terminal's: Travel.way), the line that says it is enough.
    expect(Toasts.of(c, c.history.at(-1)!, {} as Leaf).map(x => x.text)).toEqual(['You eat a ration (2 left)']);
    const way = Travel.way(t.session.journeyed!).map(l => ({ ...l, kind: 'change' as const }));
    expect(way.map(l => l.text)).toEqual(['You eat a ration (2 left).']);
    expect(Toasts.of(c, c.history.at(-1)!, { exchange: { lines: way, notes: [], tone: 'act' } })).toEqual([]);
  });
});

const toast = (text: string): Toast => ({ id: 'coin', kind: 'coin', text, of: [] });
describe('every client', () => {
  it('draws the same toasts from the same result, in a line of their own', async () => {
    const t = await ask(await start(), 'wage'), leaf = t.leaf, line = 'You are given 14 coin (24 now) · You gain 2 rations (5 now)';
    expect(Toasts.line(leaf)).toBe(line);
    expect(new TerminalScene().lines(t.screen, leaf, 'act').at(-1)).toBe(`[${line}]`);
    // Looked at again, the place is told and the act is not.
    expect(new TerminalScene().lines(t.screen, leaf, 'look').join('\n')).not.toContain(line);
    const frame = { title: 'T', leaf, screen: t.screen, entries: [] } as unknown as Frame;
    const page = renderToStaticMarkup(createElement(ToastLine.View, { frame }));
    expect(page).toContain(`data-id="toasts" role="status"><span style="--stays:6.7s">${line}</span></p>`);
    expect(page.split(line)).toHaveLength(2);
    expect(ZxPlay.toast(frame).toast).toBe(line);
  });
  it('tells what the Book noted by the way after all else, where a client has one column for both', () => {
    const noted = { ...toast('In the Book: Grovewatch grew up here'), id: 'noted' }, paid = toast('You pay 6 coin');
    expect(Toasts.parted({ toasts: [paid, noted] })).toEqual({ came: paid.text, noted: noted.text });
    const lines = [{ text: 'Dayereth calls you over.', kind: 'goal' }, { text: noted.text, kind: ZxTold.idle }];
    const [now, after] = renderToStaticMarkup(createElement(ZxTold.Lines, { parts: { kind: 'scene', lines } })).split('</div>');
    expect(now).toMatch(/^<div class="zx-now"><p[^>]*>Dayereth calls you over\.<\/p>$/);
    expect(after).toBe(`<p class="zx-line zx-k-noted">${noted.text}</p>`);
  });
  it('and the runner, as the terminal does', async () => {
    const r = new Runner((await start()).session);
    let asked = r.said();
    for (let n = 0; n < 3 && !asked.scene.lines.some(l => l.startsWith('[')); n++) {
      const rows = [...asked.offer.primary, ...asked.offer.rest];
      const next = await r.ask(JSON.stringify({ act: (rows.find(o => /wage/.test(o.label))
        ?? rows.find(o => /Ama/.test(o.label)))!.id }));
      if ('error' in next) { throw new Error(next.error); }
      asked = next;
    }
    expect(asked.scene.lines).toContain('[You are given 14 coin (24 now) · You gain 2 rations (5 now)]');
  });
});

describe('a toast', () => {
  const frame = (toasts?: Toast[]) => ({ title: 'T', entries: [], leaf: toasts ? { toasts } : {} }) as unknown as Frame;
  const html = (toasts?: Toast[]) => renderToStaticMarkup(createElement(ToastLine.View, { frame: frame(toasts) }));
  // The owner, 25 December (OR-11370): above the likenesses, "plain text that faded away, no scrim".
  it('moves nothing and fades: plain words in the painting\'s corner, no band behind them, and gone of itself', () => {
    expect(html()).toBe('<p class="toast-line" data-id="toasts" role="status"></p>');
    expect(html([toast('You pay 6 coin')]).replace(/<span[^>]*>You pay 6 coin<\/span>/, '')).toBe(html());
    const css = readFileSync('web/reader/stage.css', 'utf8');
    const rule = (at: string) => css.split(`${at} {`)[1]!.split('}')[0]!;
    expect(rule('.toast-line')).toMatch(/position: fixed[^]*pointer-events: none/);
    // Over the likenesses, as high as they stand (ToastLine.above).
    expect(rule('.toast-line')).toContain('bottom: calc(var(--safe-y, 28px) + var(--faces-h, 0px))');
    const span = rule('.toast-line > span');
    for (const drawn of [rule('.toast-line'), span]) { expect(drawn).not.toMatch(/background|border|backdrop/); }
    expect(rule('.toast-line')).toMatch(/text-shadow: 1px 1px 1px var\(--ground\)/);
    expect(span).toMatch(/color: var\(--ivory\)/);
    expect(span).toMatch(/animation: toast-gone \S+ \S+ var\(--stays, 5\.5s\) forwards/);
    // Only its going is moved, and never a colour.
    expect(/@keyframes toast-gone \{ to \{ ([^}]*) \} \}/.exec(css)![1]).toBe('opacity: 0; visibility: hidden;');
  });
  it('stays as long as it takes to read', () => {
    const words = (n: number) => Array.from({ length: n }, () => 'word').join(' ');
    expect([2, 12, 30].map(n => ToastLine.stays(words(n)))).toEqual(['5.5', '6.0', '12.0']);
    expect(html([toast(words(30))])).toContain('style="--stays:12.0s"');
  });
  it('is whole on the Spectrum, in a line of its own over the rows, there with nothing in it', () => {
    expect(ZxPlay.toast(frame()).toast).toBe('');
    const css = readFileSync('web/reader/spectrum.css', 'utf8'), rule = /\.zx-toast \{([^}]*)\}/.exec(css)![1]!;
    expect(rule).toContain('overflow-wrap: anywhere');
    expect(rule).not.toMatch(/ellipsis|nowrap|animation|transition/);
  });
  it('asks for nothing: no control, and nothing to put away', () => {
    expect(html([toast('You pay 6 coin')])).not.toMatch(/<button|<a |aria-live="assertive"|role="alert"/);
  });
});
