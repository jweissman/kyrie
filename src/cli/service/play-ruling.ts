import { z } from 'zod';
import { createHash } from 'node:crypto';
import { MercyPhrases, type PhraseMatch } from 'kyr-lang';
import { SceneTexts } from '../scene-texts';
import { NodeBundleSource } from '../../campaign/node-bundle-source';
import type { Entity } from 'kyr-lang';

// What a narrator may rule, on a player's explicit attempt the world does not offer (DR-471): a one-action extension
// of the place's own module, its effects the authors' Mercy phrases (data/rules/scene.mercy) or single Kyr changes of
// names alone (no string, block or query). What it compiles to is then vetted change by change (RulingVet).
const skills = ['persuasion', 'insight', 'performance', 'lore', 'stealth', 'deception', 'brawn', 'woodcraft',
  'intimidation', 'mending', 'wayfinding', 'climbing', 'rites', 'tumbling', 'lockwork', 'trapwork', 'digging'] as const;
const statement = /^(Assert|Retract|Increase|Decrease|Give|Spend|Set) [\w ,()+-]+\.?$/;

export interface RulingTerms {
  form: 'ruling'; label: string; intent: string; reason: string; actionId: string; key: string; host: string;
  at: string; with?: string; minutes: number; check?: { skill: string; difficulty: string }; standing: boolean;
  success: string[]; failure: string[]; result: string; otherwise?: string; later?: Later;
  effects?: { success: string[]; failure: string[]; later?: string[] };
}
// What comes due of a ruling, so many hours after it went one way (or either): kept by the world from the moment it
// is ruled (DR-045), and happening wherever the company is then, its words heard only where it was ruled.
export interface Later { hours: number; on: 'success' | 'failure' | 'either'; says: string; effects: string[] }
export interface RulingPlace { host: string; hostName: string; here: string; entities: readonly Entity[] }
type Proposed = z.infer<typeof PlayRuling.proposal>;
interface Read { statements: string[]; needs?: string }

export class PlayRuling {
  private static prose(most: number) { return z.string().trim().min(1).max(most); }
  private static effects(least: number, most: number) {
    return z.array(z.string().trim().min(1).max(160)).min(least).max(most);
  }
  static readonly proposal = z.object({
    sessionId: z.string().min(1).max(64), expectedRevision: z.number().int().nonnegative(), actor: z.literal('party'),
    label: this.prose(80).describe('The attempt as a menu row, in the player\'s voice: "Pry the grate open"'),
    intent: this.prose(300).describe('The player\'s own words'),
    reason: this.prose(300).describe('Why it is plausible here'),
    with: z.string().trim().min(1).max(80).optional().describe('Someone who must be here for it: an id or a name'),
    skill: z.enum(skills).optional().describe('Omit only for an attempt that can cost or tell, never gain'),
    difficulty: z.enum(['dc_easy', 'dc_fair', 'dc_hard', 'dc_formidable']).optional(),
    minutes: z.number().int().min(1).max(240),
    standing: z.boolean().optional().describe('Teach the world this act: offered again here, once a day'),
    success: this.effects(1, 6).describe('Mercy phrases ("Hob liked that", "pay Nell 2 gold") or Kyr '
      + 'changes ("Assert grateful(hob, actor).", "Increase standingWith(nell, actor) by 1.")'),
    failure: this.effects(0, 4).optional().describe('On a failed check: costs and told things only'),
    result: this.prose(240), otherwise: this.prose(240).optional(),
    later: z.object({ hours: z.number().int().min(1).max(72), on: z.enum(['success', 'failure', 'either']),
      says: this.prose(240), effects: this.effects(1, 4) }).strict().optional()
      .describe('What comes due hours later: a promise kept, a debt called, word that gets round'),
  }).strict();
  static readonly resolution = this.proposal.extend({
    requestId: z.string().min(1).max(100), proposalId: z.string().length(64),
  });
  // Phrases refused before anything is compiled, with why; everything else is vetted as it compiles (RulingVet).
  static readonly refused: Record<string, string> = {
    dies: 'a death is the dice\'s alone', fight: 'a fight is begun by an offered act',
    moves: 'travel unfolds leg by leg', leaves: 'travel unfolds leg by leg', takenFrom: 'travel unfolds leg by leg',
    broughtTo: 'travel unfolds leg by leg', leavesYou: 'a companion goes of their own accord',
    raise: 'no raw measure', against: 'the dice are not ruled', easier: 'the dice are not ruled',
    wantsBy: 'a companion asks their own favours', refusedFavour: 'a companion asks their own favours',
    joins: 'use "you can recruit {person}"', check: 'use skill and difficulty', time: 'use minutes',
    hour: 'use minutes', hours: 'use minutes', minutes: 'use minutes',
  };

  // The terms and the module's Kyr, or a refusal that says which rule refused it.
  static write(proposal: Proposed, place: RulingPlace, library: MercyPhrases) {
    const { skill, difficulty, failure = [], otherwise } = proposal;
    if (!skill !== !difficulty) { throw new Error('Name skill and difficulty together, or neither'); }
    if (!skill && (failure.length || otherwise)) { throw new Error('Without a check there is no failure to rule'); }
    if (skill && !otherwise) { throw new Error('A check needs its otherwise line'); }
    if (proposal.later && proposal.later.on !== 'success' && !skill) {
      throw new Error('Without a check, only a success comes due later');
    }
    const won = proposal.success.map(p => this.read(p, place, library));
    const lost = failure.map(p => this.read(p, place, library));
    const present = proposal.with === undefined ? undefined : this.entity(proposal.with, place);
    if (proposal.with !== undefined && !present) { throw new Error(`No one here is called "${proposal.with}"`); }
    const key = createHash('sha256').update(proposal.intent.toLowerCase().replace(/\W+/g, ' ').trim()).digest('hex')
      .slice(0, 12);
    const at = `${place.host}__${place.here}`;
    const terms: RulingTerms = { form: 'ruling', label: this.clean(proposal.label), intent: proposal.intent,
      reason: proposal.reason, key, host: place.host, at, ...present ? { with: `${place.host}__${present}` } : {},
      actionId: `${place.host}__ruling_${key}(party,${at})`, minutes: proposal.minutes,
      ...skill ? { check: { skill, difficulty: difficulty! } } : {}, standing: !!proposal.standing,
      success: proposal.success, failure, result: this.clean(proposal.result),
      ...otherwise ? { otherwise: this.clean(otherwise) } : {},
      ...proposal.later ? { later: { ...proposal.later, says: this.clean(proposal.later.says) } } : {} };
    const due = proposal.later?.effects.map(p => this.read(p, place, library));
    return { terms, kyr: this.kyr(terms, place, { won, lost, present, ...due ? { due } : {} }) };
  }
  // One action, latched: once ever, or (standing) once a day, either way it goes.
  private static kyr(terms: RulingTerms, place: RulingPlace,
    { won, lost, present, due }: { won: Read[]; lost: Read[]; present?: string; due?: Read[] }): string {
    const k = terms.key, needs = [...won, ...lost].flatMap(r => r.needs ? [r.needs] : []);
    const latch = terms.standing ? [`Measure ruledNext_${k}(group).`, `day(clock) >= ruledNext_${k}(actor)`,
      `Set ruledNext_${k}(actor) to day(clock) + 1.`] : [`Relation ruled_${k}(group).`, `not ruled_${k}(actor)`,
      `Assert ruled_${k}(actor).`];
    const later = terms.later && due ? this.due(terms.later, k, place.here, due) : undefined;
    const sides = later ? [later.on.includes('success') ? latch[2] + ' ' + later.set : latch[2]!,
      later.on.includes('failure') ? latch[2] + ' ' + later.set : latch[2]!] : [latch[2]!, latch[2]!];
    return [`Module ${place.host} "${this.clean(place.hostName)}" {`, `  ${latch[0]}`, ...later ? later.lines : [],
      `  Action ruling_${k} "${terms.label}" at ${place.here}${present ? ` with ${present}` : ''} {`,
      `    Requires ${[latch[1], ...needs].join(' and ')}.`, `    Time ${terms.minutes} minutes.`,
      ...terms.check ? [`    Resolve check(actor, ${terms.check.skill}, ${terms.check.difficulty}).`] : [],
      `    On success { ${this.body(sides[0]!, won)} }`, ...terms.check ? [`    On failure { ${this.body(sides[1]!, lost)} }`] : [],
      `    Result "${terms.result}".`, ...terms.otherwise ? [`    Otherwise "${terms.otherwise}".`] : [], '  }', '}'].join('\n');
  }
  // A measure set to the watch it falls due (a watch is ten minutes), and the rule that keeps it then, once.
  private static due(later: Later, k: string, here: string, due: Read[]) {
    const when = [`dueAt_${k}(party) >= 1`, `watch(clock) >= dueAt_${k}(party)`,
      ...due.flatMap(r => r.needs ? [this.party(r.needs)] : [])].join(' and ');
    const effects = [`Set dueAt_${k}(party) to 0.`, ...due.flatMap(r => r.statements.map(t => this.party(t)))].join(' ');
    return { on: later.on === 'either' ? ['success', 'failure'] : [later.on],
      set: `Set dueAt_${k}(actor) to watch(clock) + ${later.hours * 6}.`,
      lines: [`  Measure dueAt_${k}(group).`, `  Rule ruling_${k}_due heard at ${here} when ${when} says "${later.says}" { ${effects} }`] };
  }
  // A rule has no actor: the company is the party.
  private static party(text: string): string { return text.replace(/\bactor\b/g, 'party'); }
  private static body(latch: string, side: Read[]): string { return [latch, ...side.flatMap(r => r.statements)].join(' '); }
  private static read(words: string, place: RulingPlace, library: MercyPhrases): Read {
    return statement.test(words) ? this.statement(words, place) : this.phrase(words, place, library);
  }
  // A change written in Kyr: one statement, of names only (no string, block or query), the place's own by its names.
  private static statement(words: string, place: RulingPlace): Read {
    let text = words.replace(/\.?$/, '.');
    for (const name of new Set(text.match(/\b[a-z][a-z0-9]*__\w+/g) ?? [])) {
      if (!name.startsWith(`${place.host}__`)) { throw new Error(`${name} is not of this place's world`); }
      text = text.replaceAll(name, name.slice(place.host.length + 2));
    }
    return { statements: [text.replace(/\bparty\b/g, 'actor')] };
  }
  // A phrase read as the scene compiler reads an act's: the first reading whose holes the place's names fill.
  private static phrase(words: string, place: RulingPlace, library: MercyPhrases): Read {
    const matches = library.matches(words);
    if (!matches.length) {
      throw new Error(`Neither a Mercy phrase nor a Kyr change: "${words}". Read capabilities.adjudication`);
    }
    let unread = '';
    for (const match of matches) {
      const why = this.refused[match.phrase.name];
      if (why) { throw new Error(`Refused "${words}": ${why}`); }
      const values = this.values(match, place);
      if (typeof values === 'string') { unread = values; continue; }
      const filled = MercyPhrases.fill(match.phrase, values);
      if (!filled.statements.length) { throw new Error(`Refused "${words}": a condition, not an act`); }
      if (filled.parts.length) { throw new Error(`Refused "${words}": it would roll or take time of its own`); }
      return { statements: filled.statements, needs: filled.needs };
    }
    throw new Error(`Cannot read "${words}": ${unread}`);
  }
  private static values({ phrase, words }: PhraseMatch, place: RulingPlace): Record<string, string> | string {
    const values: Record<string, string> = { who: 'actor', here: place.here };
    for (const hole of phrase.holes) {
      if (MercyPhrases.given.includes(hole.name)) { continue; }
      const said = words[hole.name]?.trim() ?? '';
      if (hole.type === 'integer') {
        if (!/^\d{1,3}$/.test(said) || Number(said) < 1) { return `${hole.name} must be a number from 1`; }
        values[hole.name] = said;
        continue;
      }
      const name = ['person', 'place', 'thing', 'belief', 'fact'].includes(hole.type) ? this.entity(said, place)
        : /^[a-z][a-z0-9_]*$/.test(said) ? said : undefined;
      if (!name) { return `no ${hole.type} here is called "${said}"`; }
      values[hole.name] = name;
    }
    return values;
  }
  // A name as the place's module wrote it: its id with or without the module's prefix, or what it is called.
  private static entity(said: string, place: RulingPlace): string | undefined {
    const prefix = `${place.host}__`, lower = said.toLowerCase().replace(/^the\s+/, '');
    const own = place.entities.filter(e => e.id.startsWith(prefix));
    const found = own.find(e => e.id === said || e.id === prefix + said)
      ?? own.find(e => e.name.toLowerCase().replace(/^the\s+/, '') === lower);
    return found?.id.slice(prefix.length);
  }
  private static clean(text: string): string {
    return text.replace(/["\\{}]/g, m => m === '"' ? '\u2019' : '').replace(/\s+/g, ' ').trim();
  }
  static library(): MercyPhrases { return SceneTexts.phrases(NodeBundleSource.root); }
  // Every act phrase a narrator may use, as its readings, for capabilities.
  static vocabulary(): string[] {
    return this.library().phrases().filter(p => !this.refused[p.name] && p.body.trim()).flatMap(p => p.readings);
  }
}
