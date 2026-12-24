// The scene script read (Scene.ohm, SceneScript): a file's front matter and its pages, each a run of beats as the
// author wrote them, with the line each began on. Nothing here is lowered yet (SceneLowering).
export type PageKind = 'SCENE' | 'SITUATION' | 'EVENT' | 'QUEST' | 'PERSON' | 'ENDING' | 'CHAPTER' | 'THING' | 'GLOSSARY' | 'CAST' | 'PLACES' | 'WAYS' | 'THINGS'
  | 'STAKES' | 'AIMS';
// The script's sections (## Glossary, ## Cast, ## Places, ## Ways, ## Things, ## Stakes, ## Aims): what it names,
// never pages played.
export const sections: readonly PageKind[] = ['GLOSSARY', 'CAST', 'PLACES', 'WAYS', 'THINGS', 'STAKES', 'AIMS'];
export interface SceneAct { text: string; line: number }
interface Said { line: number; acts: SceneAct[] }
export type Beat =
  | Said & { kind: 'speech'; colon?: true; speaker: string; parentheticals: string[]; words: string; directions: string[];
    guards: string[] }
  | Said & { kind: 'narration'; text: string; guards: string[]; link?: string }
  | Said & { kind: 'acts'; link?: string }
  | Said & { kind: 'choice'; guards: string[]; label: string; told: string; directions: string[]; link?: string }
  // A choice under its scene (`* label [bracket] -> link`) and a check's outcome under it (`success: … -> link`).
  | { kind: 'option'; label: string; guards: string[]; link?: string; line: number }
  | Said & { kind: 'branch'; outcome: 'success' | 'failure'; words: string; directions: string[]; link?: string }
  | { kind: 'slug'; text: string; line: number }
  | { kind: 'transition'; word: string; text: string; line: number }
  | { kind: 'fence'; text: string; line: number; lines: number }
  // made: what a reader that writes the line (a persona's key, PersonaScript) makes of it, as the parser's own part.
  | { kind: 'plain'; text: string; guards: string[]; line: number; made?: { field: string; value: unknown } };
export interface ScenePage { kind: PageKind; id: string; head: string; line: number; beats: Beat[] }
// lead: the file's own World Kyr, before any page (its fences).
export interface SceneFile { file: string; front: Record<string, string>; lead: Beat[]; pages: ScenePage[];
  // A person's own file (.persona: PersonaScript): whose it is, and each name its front matter writes, at its line.
  persona?: { id: string; written: PersonaWritten[] } }
// A name a persona's front matter writes (`at: deck`, `persona: wit 6`), as the Kyr it lowers to names it (deck,
// persona_wit), at the line and column it is written: where binding says it, if it binds to nothing.
export interface PersonaWritten { name: string; line: number; column: number; key: string }
// A .persona as its grammar reads it (SceneScript.parts): its front matter's entries, each at its line, the lines
// before its first page (what they say on meeting) and its pages.
export interface PersonaParts { entries: { key: string; value: string; line: number; column: number }[]; lines: Beat[];
  pages: ScenePage[] }
// A line the engine can only fictionalise (the seam report): what was written, and the capability it asks for. An
// error is a line that cannot be lowered at all (an act no phrase reads): it fails the module, never told as flavour.
export type SeamKind = 'narration' | 'camera' | 'montage' | 'interstitial' | 'heard' | 'name' | 'time' | 'cut'
  | 'direction';
export interface Seam { file: string; line: number; kind: SeamKind; text: string; wants: string; error?: boolean }
