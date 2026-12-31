import type { Frame } from '../../src/creation/protocol';
import type { Fact } from './looks';

// The facts a page may say of a moment beside its telling and its rows, from the frame the engine sends of it: where
// one is and what is about it, the day and the hour, the weather, the coin, the food, who is of the company and how
// they are. Each is said with what a row would say that turned on it. company: a page that is of the company
// themselves, their own or a fight's, on which who they are always bears.
export class Facts {
  static readonly bearing = { time: '\\b(wait|rest|sleep|night|dawn|morning|camp)\\b',
    sky: '\\b(wait|rest|camp|shelter|country)\\b', coin: '\\b(coins?|gold|silver|buy|sell|hire|pay|price|trade|haggle)\\b',
    food: '\\b(eat|food|rations?|meal|camp|hungry)\\b' };
  static of(frame: Frame, company = !!frame.combat): Fact[] {
    const { screen: s } = frame, { bearing } = this;
    const trading = !!frame.question?.talk?.trading, path = (s.path ?? []).slice(0, -1);
    // Any day and any hour: the clock has moved on by the time a fight is met.
    const day = ['\\bday \\d+\\b', '\\b\\d?\\d:\\d\\d\\b', ...s.date ? [this.plain(s.date.short)] : []].join('|');
    return [
      { id: 'the place', says: this.whole(s.place?.name ?? '') },
      ...path.map(p => ({ id: p.name, says: `\\b${this.plain(p.name)}\\b`, bears: `\\b${this.plain(p.name)}\\b` })),
      { id: 'the day', says: day, bears: bearing.time },
      ...s.weather ? [{ id: 'the weather', says: `\\b${this.plain(s.weather.replace(/g?y$/, ''))}`, bears: bearing.sky }] : [],
      { id: 'the coin', says: `\\b${s.purse.coin}\\s*(coins?|gold|crowns?|gp)\\b`, ...trading ? {} : { bears: bearing.coin } },
      ...s.purse.rations === undefined ? [] : [{ id: 'the food',
        says: `\\b${s.purse.rations}\\s*(rations?|days?|meals?)\\b|\\brations?\\b.*\\d|\\bfood\\b`, bears: bearing.food }],
      ...s.party.map(m => ({ id: m.name, says: `\\b${this.plain(m.name.split(' ')[0]!)}\\b`,
        ...company ? {} : { bears: `\\b${this.plain(m.name.split(' ')[0]!)}\\b` } }))];
  }
  private static whole(name: string): string { return this.plain(name.replace(/^(the|an?)\s+/i, '')); }
  static plain(text: string): string { return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/['’]/g, '[\'’]'); }
}
