import { buildSetting, Generator, Template, type DeemValue } from 'deem';
import data from '../../data/generation/scenes/natures.json';
import { Draw } from './land/draw';
import { PersonWords, type Feature } from '../ports/person-words';
import { ModuleSource } from './kyr-values';

// A person's nature, role and graded features (the owner's eco and chancery models, OR-2537): drawn by Deem
// (data/generation/scenes/natures.json's townsperson), keyed by the person's own stable id, the nature weighted by what
// they do (a shrine-keeper leans idealist or guardian). Written as the world's facts (data/rules/bonds.kyr: natureOf,
// roleOf, grade), so that what raises a bond with them, what they ask unasked and the voice they speak in are read from
// the world, never tagged by an author.
export interface Nature { nature: string; role: string; grades: Record<Feature, number> }
export class TownNatures {
  private static readonly setting = buildSetting(data.tables as never, data.templates as never);
  static of(key: string, occupation: string): Nature {
    const runtime = Template.bootstrapDeem({ seed: Draw.seed(key) }, this.setting);
    const context: Record<string, DeemValue> = { occupation };
    const v = Generator.gen('townsperson', { ...context, __setting: this.setting, __deemRuntime: runtime }) as
      Record<string, unknown>;
    const grades = Object.fromEntries(PersonWords.features.map(f => [f, Number(v[f])])) as Record<Feature, number>;
    if (typeof v.nature !== 'string' || typeof v.role !== 'string' || Object.values(grades).some(g => !(g >= 1))) {
      throw new Error(`A townsperson drawn for ${key} is not whole: ${JSON.stringify(v)}`);
    }
    return { nature: v.nature, role: v.role, grades };
  }
  // The person's facts, as the world holds them: on one line, each its value (ModuleSource.sharing: OR-8067).
  static lines(id: string, n: Nature): string[] {
    const provenance = { generator: 'town-natures', construct: 'Initially' };
    return [ModuleSource.sharing([ModuleSource.change('assert', 'natureOf', id, `nature_${n.nature}`),
      ModuleSource.change('assert', 'roleOf', id, `role_${n.role}`),
      ...PersonWords.features.map(f => ModuleSource.set('grade', [id, `feature_${f}`], n.grades[f]))]
      .map(initial => ({ initial, provenance })))];
  }
  // The voice they speak in: droll where their wit is high, grim where their demeanor is low, plain otherwise.
  static voice(n: Nature): 'droll' | 'grim' | 'plain' {
    return n.grades.wit >= 4 ? 'droll' : n.grades.demeanor <= 2 ? 'grim' : 'plain';
  }
}
