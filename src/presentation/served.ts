import { Owed } from '../narrative/owed';
import type { Aimed } from './aim-answer';
import { Aspects } from './aspects';
import { Attending } from './attending';
import type { Choice } from './choice-list';
import { ChoicePrice } from './choice-price';
import { Deals } from './deals';
import type { GlancePage } from './glance-page';
import type { Promoted, Why } from './glance-types';
import { Knowing } from './knowing';
import { TalkFocus } from './talk-focus';

// Who here is led to for a bed, a healing or a sale is led to for the act itself, with its price and its hours, done at
// one press ("Take a pallet by the fire from Ruth Coll · 1 coin", until morning; OR-13283). It had been their talk,
// titled by the need, that opened on the act under its first row or inside Trade: four presses for a bed, and of the
// thirty that two blind players spent at home on it between one trip and the next, most. A row that says "Talk to" is
// still a talk and pays nothing (OR-9890): this one says what it does. Whoever asks something first, or is led to for a
// word of theirs, is talked to; their talk is under who is here as ever. A thing that could be worn is no such sale:
// that is looked at first, in Trade. And so for food, to the hungry, and for the sale that the aim itself is for. And
// for what is bought to go on with: a light, and what opens the aim's way (Reading.kit). In two lives sent home for a
// crowbar, "Talk to Cedric about a crowbar" had opened twice on a word of his about something else.
type Page = Pick<GlancePage, 'scene' | 'campaign' | 'screen' | 'reading'>;
type Led = Pick<Aimed, 'acts' | 'continuance'>;
export class Served {
  private static readonly care: ReadonlySet<string> = new Set([...TalkFocus.lodging, 'work_keep', 'take_healing',
    'buy_goods', 'buy_lot', 'buy_lights']);
  static cares(c: Choice): boolean { return this.care.has(c.does ?? ''); }
  // The rows so, and the aim's own step among them still (Continuance), by the act it is now.
  static led({ acts, continuance }: Led, page: Page): Led {
    const rows = acts.map(a => this.of(a, page));
    const at = continuance && 'witness' in continuance ? acts.findIndex(a => a.choice === continuance.witness) : -1;
    return { acts: rows, ...continuance ? { continuance: at < 0 || !('witness' in continuance) ? continuance
      : { ...continuance, witness: rows[at]!.choice } } : {} };
  }
  static of(a: Promoted, page: Page): Promoted {
    const c = this.act(a, page);
    return c ? this.as(a, c, !!page.screen.expedition.hungry) : a;
  }
  // The act a talk is led for, where it is one of these.
  private static act(a: Promoted, page: Page): Choice | undefined {
    const asks = a.whys?.includes('answer');
    const who = a.exit || asks ? undefined : page.scene.subjects.find(s => s.id === a.subject);
    const all = Attending.all(who?.choices ?? []);
    if (!all.some(c => c.id === a.choice && c.opens === 'talk')) { return undefined; }
    const sold = a.why === 'spoils' ? a.inside?.find(i => i.borne)?.command : undefined;
    const led = this.bought(a, all, page) ?? all.find(c => c.command === (sold ?? a.for) && !c.disabled);
    if (!led) { return undefined; }
    const deal = !!sold || (!!a.whys?.includes('spoils') && Deals.schemas.includes(led.does ?? ''));
    // Or what brings round a buyer who will not deal with them yet (Laden.shut).
    const round = !!sold && !!page.reading.needs.shut;
    const paid = a.why === 'owed' && this.pays(led, page);
    const ware = led.does === 'buy_item' && (!!a.continues || a.why === 'dark');
    return round || (deal ? this.sale(led, page) : paid || ware || this.care.has(led.does ?? '')) ? led : undefined;
  }
  // What the aim's way wants, where the aim's step is whoever sells it.
  private static bought(a: Promoted, all: Choice[], { reading: { kit } }: Page): Choice | undefined {
    return a.continues && kit ? all.find(c => kit.has(c.command ?? '') && !c.disabled) : undefined;
  }
  // What they owe the company for a thing done, asked for. An answer that pays and is owed for nothing is theirs to
  // hear of first: "Take her basket and go" had stood on the first page of a life, the gatherer not yet spoken to.
  private static pays(c: Choice, { campaign, screen }: Page): boolean {
    const topic = c.command!.replace(/\(.*$/, '');
    return !!screen.paying?.includes(topic) && Owed.due(campaign.module, topic);
  }
  static sale(c: Choice, { campaign }: Page): boolean {
    const form = c.binds?.form;
    return Deals.schemas.includes(c.does ?? '') && !(form && Knowing.wearable(campaign, form));
  }
  private static readonly needs: readonly Why[] = ['night', 'hungry', 'hurt'];
  // As it is said standing alone, whoever does it named, and beside it what its words leave out: the coin, the hours,
  // and to the hungry the supper that comes with a bed.
  private static as(a: Promoted, c: Choice, hungry: boolean): Promoted {
    const marks = c.marks ?? [], coin = c.priced ? `${c.priced.coin} coin` : '', label = c.alone ?? c.label;
    const note = [c.priced && !ChoicePrice.says(label, c.priced.coin) ? coin : '',
      ...(c.note ?? '').split(' · ').filter(n => n !== coin),
      ...TalkFocus.lodging.has(c.does ?? '') && hungry ? ['supper with it'] : []].filter(Boolean).join(' · ');
    // What is owed is led for all that the act is (TownFirst.for), as the talk it is in draws it.
    const needs = this.care.has(c.does ?? '') ? this.needs : [], owed = a.why === 'owed';
    const whys = [a.why, ...(a.whys ?? []).filter(w => w !== a.why && (owed || needs.includes(w)))];
    const aspects = new Set([...a.continues ? ['undertaking' as const] : [], ...Aspects.of({ whys, marks })]);
    return { choice: c.id, command: c.command!, subject: a.subject!, label, why: a.why, whys, tier: a.tier, marks,
      facets: a.facets, aspects: [...aspects], ...note ? { note } : {}, ...a.continues ? { continues: true } : {} };
  }
}
