import library from '../../data/paintings/library.json';

// A group of the library's top level: its emblem, its name, a line of what it holds, and its chapters in order.
export interface Group { id: string; title: string; emblem: string; line: string; chapters: string[] }

// The encyclopedia's top level, nine groups by the owner's emblems (the owner, 29 November: "icons for the major
// groupings in the library: Planes, Wonders, Gods, Magic, Perks/Achievements, Callings, Lives/Professions,
// Animals, Plants. Let's try to order things into one of those if we can just to keep the top-level manageable").
// Each chapter's group is one line here, easy to move: the peoples are the planes' ("everyone comes from somewhere"),
// and the world's ages (its history and its tongues) and its lands of rumour stand with them; the mundane arms and
// gear are the tools of lives, their treasure (the stones) the wonders'.
export class EncyclopediaGroups {
  static readonly placed: Readonly<Record<string, string[]>> = {
    planes: ['planes', 'peoples', 'lands', 'history', 'tongues'], wonders: ['wonders'], gods: ['gods'],
    magic: ['magic', 'conditions'], perks: ['perks'], callings: ['callings'], lives: ['lives', 'arms'],
    animals: ['creatures'], plants: ['plants'] };
  static readonly lines: Readonly<Record<string, string>> = {
    planes: 'Imbar and the planes beyond it, the peoples who came out of them, and the world\'s ages.',
    wonders: 'The things of power found in Imbar, and its treasure.',
    gods: 'The gods of Imbar, each by the domains it answers in.',
    magic: 'The spells, prayers and techniques, and what comes over a body.',
    perks: 'What sets a person apart: gifts and feats.',
    callings: 'What a person is trained to, and how far it takes them.',
    lives: 'What a person did before setting out, and the tools of each life.',
    animals: 'The beasts, monsters and strange folk of Imbar.',
    plants: 'What grows wild in Imbar, and where to look for it.' };
  static readonly all: Group[] = library.groups.map(g => ({ id: g.id, title: g.title, emblem: g.file,
    line: EncyclopediaGroups.lines[g.id] ?? '', chapters: [...EncyclopediaGroups.placed[g.id] ?? []] }))
    .sort((a, b) => EncyclopediaGroups.order.indexOf(a.id) - EncyclopediaGroups.order.indexOf(b.id));
  // In the owner's order.
  static get order(): string[] {
    return ['planes', 'wonders', 'gods', 'magic', 'perks', 'callings', 'lives', 'animals', 'plants'];
  }
  // The group a chapter is in.
  static of(chapter: string): Group | undefined {
    return EncyclopediaGroups.all.find(g => g.chapters.includes(chapter));
  }
  // The chapters in the groups' order, each group's in its own.
  static rank(chapter: string): number {
    const g = EncyclopediaGroups.of(chapter);
    return g ? EncyclopediaGroups.all.indexOf(g) * 100 + g.chapters.indexOf(chapter) : 10000;
  }
}
