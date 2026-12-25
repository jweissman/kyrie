import book from '../../../data/generation/deep/mint-bonds.json';
import key from '../../../data/generation/deep/mint.json';
import { Draw } from '../land/draw';
import { KyrTemplates } from '../kyr-template';

export type MintRole = keyof typeof book.bonds;
export type MintTown = { id: string; name: string } & Partial<Record<MintRole, string>>;
export type MintPlan = ReturnType<typeof MintPlans.draw>;

// A house is drawn by its ground and the person whose business brought it there. Each roll belongs
// to one feature of the house. Finding a second entrance or visiting another house first changes none.
export class MintPlans {
  static draw(ground: string, home: MintTown, buried: boolean) {
    const roles = Object.keys(book.bonds) as MintRole[];
    const role = roles.sort((a, b) => Draw.race(`${ground}:claim:${home.id}:${a}`)
      - Draw.race(`${ground}:claim:${home.id}:${b}`))[0]!;
    const person = home[role] ?? home.name, bond = book.bonds[role];
    const seed = `${ground}:${home.id}:${role}:${person}`;
    const boss = buried ? new Draw(`${seed}:mistress`).pick(book.masters) : 'Dame Orra';
    const house = buried ? new Draw(`${seed}:house`).pick(book.houses) : 'the Mint of the Dead';
    const room = key.rooms.find(r => r.id === bond.node)!.name;
    const values = { boss, house, town: home.name, person, room, title: bond.title };
    const words = Object.fromEntries(Object.entries({ ...book.buried, ...bond })
      .map(([k, v]) => [k, KyrTemplates.fill([String(v)], values)[0]!]));
    const roads = book.routes.map(r => ({ from: r.from, way: r.name,
      to: Draw.ranked(`${seed}:passage:${r.from}`, r.ends)[0]! }));
    const posts = ['13', '23', '35'];
    const guards = Draw.deal(`${seed}:guard`, book.guards.map(g => g.species), posts);
    const prizes = Draw.deal(`${seed}:prize`, book.relics, posts);
    const early = buried && new Draw(`${seed}:muster`).chance(0.5);
    return { buried, seed, role, boss, house, bond, roads, guards, prizes, early,
      words: { ...values, ...words, patron: `${home.id}_${role}`, item: bond.prize } as Record<string, string> };
  }

  static room(plan: MintPlan, r: typeof key.rooms[number]) {
    const { buried, words, boss, bond } = plan;
    const alternate = book.alternates.find(a => a.room === r.id);
    const change = buried && alternate && new Draw(`${plan.seed}:puzzle:${r.id}`).chance(0.5);
    const guard = book.guards.find(g => g.species === plan.guards.get(String(r.id)));
    const relic = plan.prizes.get(String(r.id));
    const fight = buried && guard ? { ...guard, rank: 12 } : r.fight;
    const [seen, after, label] = KyrTemplates.fill([r.seen, r.after, fight?.label ?? ''], { boss });
    return { ...r, seen: seen!, after: buried && r.id === 1 ? words.penny!
      : buried && r.id === 41 ? words.die! : after!,
      ...change ? alternate : {},
      prize: buried && relic ? [...r.prize, relic] : r.prize,
      fight: r.id === 8 && fight ? { ...fight, label: buried ? words.label! : label!,
        species: buried ? bond.species : fight.species } : fight };
  }
}
