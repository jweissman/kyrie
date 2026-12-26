import { Draw } from './land/draw';
import { Foundings } from './founding';
import { SettlementScenes } from './settlement-scenes';
import { VoiceWords } from 'kyr-lang';
import type { Region, Settlement } from './region-writer';
import { RegionKey } from './region-key';
import tables from '../../data/generation/scenes/traffic.json';

// The news of a place, as those who go about the country tell it: how life goes there, and the gossip of a place of
// its kind. A traveller on the road tells it of where they came from; someone whose work takes them round the roads
// (a tinker crying "news for nothing") tells it of a neighbouring place.
// Whom a stranger asks what the matter is.
export type Asked = 'innkeeper' | 'merchant' | 'priest';
export class RegionNews {
  // The gossip is the teller's own, drawn for them, and while a country is written (see writing), none that anyone in
  // it has told already, of that place or another of its kind, while there are others: two travellers come from one
  // place told the same, word for word, and two places had the same rumour but for the name (NAR-04).
  // One who tells of a place again tells the same news of it.
  private static readonly told = new WeakMap<Region, Map<string, string>>();
  static writing<T>(region: Region, write: () => T): T {
    this.begin(region);
    try { return write(); } finally { this.end(region); }
  }
  // A country's writing begun and ended apart, where it is left and taken up again (RegionWriter.stepped).
  static begin(region: Region): void { this.told.set(region, new Map()); }
  static end(region: Region): void { this.told.delete(region); }
  static of(region: Region, s: Settlement, teller = ''): Record<string, string> {
    const i = region.settlements.indexOf(s), f = Foundings.of(region, i), told = this.told.get(region);
    const kind = (tables.gossip as Record<string, string[]>)[f.kind] ?? tables.gossip.farm, key = `${teller}:${s.id}`;
    const order = new Draw(`${RegionKey.town(region, s)}:${teller}:gossip`).shuffle([...kind]), used = new Set(told?.values());
    const gossip = told?.get(key) ?? order.find(line => !used.has(line)) ?? order[0]!;
    told?.set(key, gossip);
    return { from: s.name, life: SettlementScenes.life(region, i) ?? '', gossip };
  }
  // What is the matter in a place, as its keeper, its merchant and its priest say it: what the roads tell of one of its
  // kind, each a different piece of it, and none told in two places of a kind while there are others (CO-03: every town
  // but the first had said the same three things, of a lodger and a cellar it had not). Not what only a stranger to the
  // place would say of it.
  static readonly abroad = /up there|newcomers|\btheirs\b|^Their|^They bake/;
  static own(region: Region, s: Settlement): Record<Asked, string> {
    const { kind, lines } = this.home(region, s);
    const alike = region.settlements.filter(t => this.home(region, t).kind === kind);
    const dealt = Draw.deal(`${RegionKey.of(region)}:matters:${kind}`, lines,
      alike.flatMap(t => [`${t.id}_innkeeper`, `${t.id}_merchant`, `${t.id}_priest`]));
    return { innkeeper: dealt.get(`${s.id}_innkeeper`)!, merchant: dealt.get(`${s.id}_merchant`)!,
      priest: dealt.get(`${s.id}_priest`)! };
  }
  // What the roads tell of a place's kind that its own people would say too; a kind with none of its own as a farm.
  private static home(region: Region, s: Settlement): { kind: string; lines: string[] } {
    const { kind } = Foundings.of(region, region.settlements.indexOf(s));
    const all = tables.gossip as Record<string, string[]>;
    const lines = (all[kind] ?? []).filter(l => !this.abroad.test(l));
    return lines.length ? { kind, lines } : { kind: 'farm', lines: all.farm! };
  }
  // What someone of the place has heard of a neighbour, in the travellers' words, but not as come from it that morning.
  static heard(region: Region, near: Settlement, who: { name: string; pronoun: string; key: string }): string {
    const told = tables.news.filter(t => !/this morning/.test(t)), words = this.of(region, near, who.key);
    const text = new Draw(`${RegionKey.of(region)}:${who.key}:news`).pick(told).replace(/\{Name\}/g, who.name)
      .replace(/\{(from|life|gossip)\}/g, (m, k: string) => words[k] ?? m);
    return VoiceWords.render(text, { pronoun: who.pronoun });
  }
}
