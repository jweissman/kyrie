import type { PerkDeclaration } from 'kyr-lang';
import skills from '../../data/catalog/skills.json';
import abilities from '../../data/catalog/abilities.json';
import orsino from '../../data/catalog/orsino/abilities.json';
import persona from '../../data/generation/tables/persona.json';
import { ActorValues } from '../rules/actor-values';

// Whether each name a perk goes by is one the rules hold (OR-11094): what it is offered on, a quality or a word of the
// persona, the skill it teaches, proves or raises, and the ability it grants. A word that is neither had read as
// nought, and its perk was never offered to anyone, unsaid. Mercy knows no skill and no quality (MercyPerks): the
// setting holds the text to its own, wherever the text is read (scripts/perk-reading.ts, PerkForms.read).
export class PerkNames {
  static readonly words: readonly string[] = Object.keys(persona.personaWords.groups);
  // Each name unknown, where it is written.
  static unknown(perks: readonly PerkDeclaration[], file: string): string[] {
    const qualities: readonly string[] = ActorValues.attributes, taught = Object.keys(skills.skills);
    const granted: object = { ...orsino.abilities, ...abilities.abilities };
    return perks.flatMap(p => [
      ...(Array.isArray(p.offered) ? p.offered : []).filter(c => c.kind === 'quality')
        .flatMap(c => c.values).filter(v => !qualities.includes(v) && !this.words.includes(v))
        .map(v => `${file}:${p.line}: perk ${p.id} is offered on ${v}, which is no quality and no word of the persona`),
      ...[...p.effects.filter(e => ['teach', 'prove', 'checks'].includes(e.verb)).map(e => e.target!),
        ...(Array.isArray(p.offered) ? p.offered : []).filter(c => c.kind === 'knowing').flatMap(c => c.values)]
        .filter(skill => !taught.includes(skill) && skill !== p.each?.variable)
        .map(skill => `${file}:${p.line}: perk ${p.id} goes by the skill ${skill}, which is none of data/catalog/skills.json`),
      ...p.effects.filter(e => e.verb === 'grant' && !(e.target! in granted))
        .map(e => `${file}:${p.line}: perk ${p.id} grants ${e.target}, which is no ability of the catalog`),
      // One of an ability's own id had been told as the ability is (GroupingContext.tell), its word unsaid.
      ...p.id in granted ? [`${file}:${p.line}: perk ${p.id} has the id of an ability`] : [],
    ]);
  }
  // The perks as they were read, refused where a name of theirs is unknown.
  static checked(perks: PerkDeclaration[], file: string): PerkDeclaration[] {
    const unknown = this.unknown(perks, file);
    if (unknown.length) { throw new Error(unknown.join('\n')); }
    return perks;
  }
}
