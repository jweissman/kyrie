import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import ancestries from '../../../../data/catalog/ancestries.json';
import religion from '../../../../data/catalog/religion.json';
import calendar from '../../../../data/imbar/calendar.json';
import shape from '../../../../data/imbar/shape.json';
import sky from '../../../../data/imbar/sky.json';
import { NodeBundleSource } from '../../../campaign/node-bundle-source';
import { EncyclopediaLore } from '../../../handbook/encyclopedia-lore';
import type { Section } from '../../../handbook/model';
import { CountryDesigns } from '../../../world/country-design';
import { BookPage } from './book-page';
import { KingdomBook } from './kingdom-book';

// The World: what is so in every country of Imbar, read from what every world is made of (data/imbar, the catalog's
// peoples and gods, the Encyclopedia's history), so that it says what the game does.
export class WorldBook {
  static write(): string {
    return BookPage.set('The World', 'Imbar is the material world, and every country is a region of it. What is here '
      + 'holds wherever a life begins; what is so of one country is in The Kingdom.', [
      ['The lie of it', this.lands()], ['Where a life may begin', this.first()], ['The year', this.year()], ['Peoples', this.peoples()],
      ['The gods', this.gods()], ...EncyclopediaLore.history().map(s => [s.title, this.told(s)] as const),
      ['Dun Rìerdan, the City of Seven Towers', this.city()], ['Beyond the world', this.planes()]]);
  }
  private static lands(): string[] {
    return ['- Every life begins in a country of its own: a chief town, villages, wild places, and older things under them.',
      ...shape.regions.map(r => {
        const [side, [near]] = Object.entries(r.where)[0] as [string, (number | null)[]];
        return `- ${BookPage.upper(r.name)} lies to the ${side}, ${near === 1 ? 'on that border' : `${near} countries off`}.`;
      }),
      '- Dun Rìerdan, the great city, is in the next country north.'];
  }
  // What a first country can be, of all this: a narrator plans within it (PlanChoices).
  private static first(): string[] {
    const { terrain, people, faith } = CountryDesigns.choices();
    const gods = Object.values(religion.deities) as { domains: string[] }[];
    return ['A first country is only some of what the world holds. The rest is a journey off, or is told of.',
      `- Its land is ${BookPage.list(terrain, 'or')}.`,
      `- It is kept by ${BookPage.list(people.map(p => KingdomBook.people(p)), 'or')} people; others live among them.`,
      `- It prays for ${BookPage.list(faith, 'or')}, to one of the ${gods.filter(g => g.domains.some(d => faith.includes(d))).length} `
        + 'gods prayed to for those. A village may keep a church of another.'];
  }
  private static year(): string[] {
    const seasons = [...new Set(calendar.months.map(m => m.season))];
    return [`Twelve months of thirty days, counted by the ${calendar.era}. A life begins on the last day of summer.`,
      ...seasons.map(s => `- ${BookPage.upper(s)}: ${BookPage.list(calendar.months.filter(m => m.season === s).map(m => m.name))}.`),
      `Whoever is born has a sign, by the month: ${BookPage.list(sky.signs.map(s => `${s.name} (${s.month})`))}.`];
  }
  private static peoples(): string[] {
    return Object.values(ancestries.ancestries).map(a => `- **${a.name}.** ${a.description}`);
  }
  private static gods(): string[] {
    const gods = Object.values(religion.deities) as { name: string; epithet?: string; domains: string[] }[];
    return Object.entries(religion.domains).map(([id, d]) => `- **${d.name}.** ${d.description} Prayed to through ${
      BookPage.list(gods.filter(g => g.domains.includes(id)).map(g => g.epithet ? `${g.name}, ${g.epithet}` : g.name)
        .map((g, i, all) => i < all.length - 1 && g.includes(',') ? `${g};` : g).slice(0, 5)).replaceAll(';,', ';')}.`);
  }
  private static told({ entries = [] }: Section): string[] {
    return entries.map(e => `- **${e.title}.** ${(e.text ?? []).join(' ')}`);
  }
  // The canon's own words for it, by its declarations: its seven towers, and the power seated in each.
  private static city(): string[] {
    const text = this.canon('dun-rierdan'), named = this.named(text);
    return [...text.matchAll(/seatedIn\((\w+), (\w+)\)/g)].map(([, power, tower]) => {
      const said = named.get(power!) ?? named.get(tower!)!;
      return `- ${BookPage.upper(named.get(tower!)!)}${named.has(power!) ? `, the seat of ${said}` : ', kept by the College of Dun Rì'}.`;
    });
  }
  // Each plane by its name, and what is seen at its threshold.
  private static planes(): string[] {
    return ['planes', 'outer'].flatMap(file => {
      const text = this.canon(file);
      return [...text.matchAll(/Observe (\w+)_seen at \S+ when true "([^"]+)"/g)].map(([, id, seen]) =>
        `- **${BookPage.upper(new RegExp(`Place ${id} "([^"]+)"`).exec(text)?.[1] ?? id!)}.** ${seen}`);
    });
  }
  private static named(text: string): Map<string, string> {
    return new Map([...text.matchAll(/Entity (\w+): identity "([^"]+)"/g)].map(m => [m[1]!, m[2]!]));
  }
  private static canon(file: string): string {
    return readFileSync(join(NodeBundleSource.root, `data/imbar/${file}.kyr`), 'utf8');
  }
}
