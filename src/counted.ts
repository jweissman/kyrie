// How many of a thing, in words ("three torches", "two sacks of bell-teeth"), and alike things counted together:
// three torches, not a torch three times, what is in use apart (the Third Night's playtest went into the dark with
// eight torches listed as one, and a pack of one row a torch is no better: AUT-22). The runtime's, imports nothing:
// the setting's tables and the player's words both count with it (MT-16).
export class Counted {
  static readonly words = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven',
    'twelve'];
  // One of a band by its place in it ("The second of the king's men": Cast).
  static readonly ordinals = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];
  static many(n: number, noun: string): string { return `${this.words[n] ?? n} ${n === 1 ? noun : this.plural(noun)}`; }
  // More than one of a thing: "sacks of bell-teeth", "torches", "thieves" ("what thiefs carry": play 11).
  // And of what is named as several already, no other word: four bandages, where a pack had held "Four bandageses"
  // (OR-13336).
  static plural(noun: string): string {
    const [head, ...of] = noun.split(' of '), last = /\w+$/.exec(head!)?.[0] ?? '', odd = this.irregular[last];
    const plural = /[^aiopsu]s$/.test(last) && last !== 'lens' ? head! : odd ? `${head!.slice(0, -last.length)}${odd}` : /(s|x|z|ch|sh)$/.test(head!) ? `${head}es`
      : /[^aeiou]y$/.test(head!) ? `${head!.slice(0, -1)}ies` : `${head}s`;
    return [plural, ...of].join(' of ');
  }
  // A name whose head word, before any preposition, is plural ("the rats under the corn-store", "the hounds", "the
  // barrow-dead"); never one called by "a" or "an", nor a beast whose own name ends as several do ("A rhinoceros stand
  // their ground and watch you").
  static several(name: string): boolean {
    const head = name.toLowerCase().split(this.where)[0]!.split(/\s+/).at(-1)?.split('-').at(-1) ?? '';
    if (/^an? /i.test(name) || /(?:ceros|cyclops|ceratops)$/.test(head)) { return false; }
    return /[^su]s$/.test(head) || ['men', 'folk', 'people', 'mice', 'geese', 'children', 'dead'].includes(head);
  }
  // Several called by how many they are, without the number: "the robbers", of "the two robbers".
  static unnumbered(name: string): string {
    const [, first, rest] = /^the ([a-z]+) (.+)$/i.exec(name) ?? [];
    return first && rest && this.words.indexOf(first.toLowerCase()) > 1 ? `the ${rest}` : name;
  }
  private static readonly where =
    /\s+(?:under|in|of|at|from|by|on|beneath|behind|near|above|below|over|beside|outside)\s+/;
  // Whose a thing is: "Naivara's", "the wolves'", "the thing in the pipes'" (it had been "the pipes's wound":
  // OR-12512).
  static whose(name: string): string { return `${name}${/^the /i.test(name) && /[^siuo]s$/.test(name) ? '\'' : '\'s'}`; }
  static readonly irregular: Record<string, string> = { thief: 'thieves', wolf: 'wolves', elf: 'elves',
    dwarf: 'dwarves', knife: 'knives', loaf: 'loaves', leaf: 'leaves', sheaf: 'sheaves', half: 'halves',
    wife: 'wives', life: 'lives', shelf: 'shelves', calf: 'calves', scarf: 'scarves', man: 'men', woman: 'women',
    caltrops: 'caltrops' };
  // Alike by name and by what else is said of them (in use, kept for someone), in the order first carried.
  static together<T extends { name: string; equipped?: boolean }>(items: T[], also?: (item: T) => string)
    : { item: T; count: number }[] {
    const out: { item: T; count: number; key: string }[] = [];
    for (const item of items) {
      const key = `${item.name}\u0000${!!item.equipped}\u0000${also?.(item) ?? ''}`, same = out.find(o => o.key === key);
      if (same) { same.count++; } else { out.push({ item, count: 1, key }); }
    }
    return out.map(({ item, count }) => ({ item, count }));
  }
}
