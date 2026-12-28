import making from '../../data/origins/making.json';

// What a life begun in a drawn country may be made of, and what is not asked of it (data/origins/making.json;
// ReferenceSettlement.offers): apart from the drawing of the country, so that a page shown before any is drawn can say
// what the making will ask (CreationAsks: New Game had promised two things it never asked, OR-11564).
export interface LifeOffered { ancestries: string[]; callings: string[]; unasked: ('before' | 'trade')[];
  cards: string[]; standings: string[] }
export class LifeOffers {
  // In the reference game's country, where every new life with no country named begins (FreshSeeds): a human.
  static reference(): LifeOffered { return this.elsewhere([...making.ancestries]); }
  // In any other: of the peoples given, those who have sat (named by who draws the country, ReferenceSettlement.offers:
  // the sitters' record is large, and this is read by the title page).
  static elsewhere(ancestries: string[]): LifeOffered {
    return { ancestries, callings: [...making.callings], unasked: [...making.unasked] as LifeOffered['unasked'],
      cards: [...making.cards], standings: [...making.standings] };
  }
}
