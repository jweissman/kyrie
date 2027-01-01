import type { CampaignView } from '../campaign-view';
import { CampaignReading } from '../presentation/campaign-reading';
import { CompanySenses } from '../presentation/company-senses';
import { CompanyTerms } from '../presentation/company-terms';
import type { GroupingContext, Row, Rule } from '../presentation/grouping-types';
import { ToldConsequences } from '../presentation/told-consequences';
import { Words } from '../presentation/words';
import { Sellers } from '../process';
import { PerkWord } from './perk-word';
import { ScreenPrices } from './screen-prices';

// The row that sells a buyer all the company found (belongings.kyr's sell_finds, OR-13283): how many things they are
// and what they fetch are its words, and what each of them is, with its coin, is read of it before it is pressed, so
// that nothing is sold unseen. Not drawn where, what an aim asks after left out, fewer than two things would go with it
// (Sellers.finds): each is still sold by itself.
export class FindsRow {
  // How each sale is worded (ChoiceGrouping.rules): what it fetches is said before it is sold (the follow-up review
  // sold a lamp and learned its price after).
  static readonly sales: Record<string, Rule> = {
    sell: { slot: 'target', param: 'buyer', path: ['Sell {ware} — {sellfee} coin'] },
    sell_finds: { slot: 'target', param: 'buyer', path: ['Sell the {finds} things you found — {findsfee} coin'],
      alone: 'Sell {buyer} the {finds} things you found · {findsfee} coin', tells: 'buyer' },
    sell_valuable: { slot: 'target', param: 'buyer', path: ['Sell {ware} — {worthfee} coin'] },
    sell_ware: { slot: 'target', param: 'buyer', path: ['Sell {ware} — {worthfee} coin'] },
  };
  private readonly finds: ReadonlyMap<string, ReturnType<typeof Sellers.finds>>;
  constructor(private readonly campaign: CampaignView, private readonly all: readonly Row[]) {
    this.finds = new Map(all.flatMap(r => this.buyer(r) ?? []).map(b => [b, Sellers.finds(campaign, b)]));
  }
  private buyer(r: Row): string | undefined {
    return FindsRow.sells(r) ? r.action.bindings?.buyer : undefined;
  }
  static sells(r: Pick<Row, 'action'>): boolean { return r.action.schema === 'sell_finds'; }
  // The frame's rows, without it where it is not drawn.
  get rows(): readonly Row[] {
    return this.finds.size ? this.all.filter(r => (this.finds.get(this.buyer(r) ?? '')?.length ?? 2) > 1) : this.all;
  }
  // What the rows' words are filled with (ChoiceGrouping): what things cost and fetch, and how many were found and the
  // coin for them by their buyer; and what a row says it tells of, by the buyer each of the things found.
  words(tell: (id: string) => string | undefined): Required<Pick<GroupingContext, 'fees' | 'terms' | 'tell'>> {
    const fees = ScreenPrices.fees(this.campaign), otherwise = PerkWord.tell.bind(PerkWord, this.campaign, tell);
    const terms = new Map(CampaignReading.hires(this.campaign).map(h => [h.who, CompanyTerms.asked(h)!]));
    if (!this.finds.size) { return { fees, terms, tell: otherwise }; }
    const said = [...this.finds].flatMap(([b, all]) => [[`finds:${b}`, all.length] as const,
      [`findsfee:${b}`, all.reduce((sum, f) => sum + f.coin, 0)] as const]);
    return { terms, tell: this.telling.bind(this, otherwise), fees: new Map([...fees, ...said]) };
  }
  private telling(otherwise: NonNullable<GroupingContext['tell']>, id: string, member?: string): string | undefined {
    return this.told(id) ?? otherwise(id, member);
  }
  // "A Delver's silver lamp at 12 coin, two lumps of star-iron at 7 coin each and a jet bead at 4 coin."
  private told(buyer: string): string | undefined {
    const at = new Map<number, string[]>();
    for (const f of this.finds.get(buyer) ?? []) {
      at.set(f.coin, [...at.get(f.coin) ?? [], CompanySenses.label(this.campaign, f.item)]);
    }
    const said = [...at].flatMap(([coin, names]) => [...new Set(names)].map(name => {
      const of = names.filter(n => n === name);
      return `${ToldConsequences.counted(of).join('')} at ${coin} coin${of.length > 1 ? ' each' : ''}`;
    }));
    return said.length ? `${Words.upper(Words.listed(said))}.` : undefined;
  }
}
