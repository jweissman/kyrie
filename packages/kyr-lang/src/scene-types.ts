// The scene script read (Scene.ohm, SceneScript): a file's front matter and its pages, each a run of beats as the
// author wrote them, with the line each began on. Nothing here is lowered yet (SceneLowering).
export type PageKind = 'SCENE' | 'SITUATION' | 'SET' | 'EVENT' | 'QUEST' | 'PERSON' | 'ENDING' | 'CHAPTER' | 'THING';
export interface SceneAct { text: string; line: number }
interface Said { line: number; acts: SceneAct[] }
export type Beat =
  | Said & { kind: 'speech'; speaker: string; parentheticals: string[]; words: string; directions: string[] }
  | Said & { kind: 'narration'; text: string; guards: string[] }
  | Said & { kind: 'acts' }
  | Said & { kind: 'choice'; guards: string[]; label: string; told: string; directions: string[]; link?: string }
  | { kind: 'slug'; text: string; line: number }
  | { kind: 'transition'; word: string; text: string; line: number }
  | { kind: 'fence'; text: string; line: number; lines: number }
  | { kind: 'plain'; text: string; guards: string[]; line: number };
export interface ScenePage { kind: PageKind; id: string; head: string; line: number; beats: Beat[] }
// lead: the file's own World Kyr, before any page (its fences).
export interface SceneFile { file: string; front: Record<string, string>; lead: Beat[]; pages: ScenePage[] }
// A line the engine can only fictionalise (the seam report): what was written, and the capability it asks for. An
// error is a line that cannot be lowered at all (an act no phrase reads): it fails the module, never told as flavour.
export type SeamKind = 'narration' | 'camera' | 'montage' | 'interstitial' | 'heard' | 'name' | 'time' | 'cut'
  | 'direction';
export interface Seam { file: string; line: number; kind: SeamKind; text: string; wants: string; error?: boolean }
