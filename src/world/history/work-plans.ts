import { Draw } from '../land/draw';
import { ModuleSource } from '../kyr-values';
import type { Cover } from '../land/land-cover';

// One part of a plan: Kyr lines, how likely it is to be chosen among the others of its group, and the value its
// work must have for it to be chosen at all ("if twin": only for a tower with a twin).
export interface PlanSection {
  group: string; option: string; weight: number; lines: string[]; when?: string; unless?: string;
}
// A plan for one kind of work: what it is, where it can stand, what it looks like from outside, what its makers
// called it, how dangerous it is, and its Kyr: the base, and in each other group (what later peoples made of it,
// what lives there now) a choice of sections.
export interface WorkPlan {
  id: string; about: string; art: string; kind: string; ground: Cover[]; near?: string; seen: string;
  // How many of its works a country holds, where its makers' art is its own (@count 3; one where it says nothing).
  count?: number;
  // How it looks from outside in each of its shapes, when that differs (@seen a round tower | a square tower | …).
  looks?: string[];
  // What each of its shapes is, a word the map draws it by (@forms round | square | fallen), in the order of its looks.
  forms?: string[];
  // What its makers named works of its kind: a noun to go with the art's own words ("pool"), or a pair ("deep/pool").
  names: string[]; danger: number; sections: PlanSection[];
  // The greatest of its makers' works in a region (@great): hidden from the folk, found by knowing the makers' story.
  great?: boolean;
  // The room of it (@lair) where whatever moves in when it stands empty makes its den (see RegionRenewal).
  lair?: string;
  // A deep site (see DeepSites): generated from what it was for, not written from sections.
  deep?: boolean;
  // The links of an expedition its works may not make, each with why (@declines successor: its sight-line has
  // fallen); as KitManifest.declines.
  declines?: Record<string, string>;
}

// Works are written as Kyr templates (data/generation/works/*.kyrt): a few header lines, then sections. The base
// section is always written; of every other group one section is chosen, by weight, for each work. Placeholders in
// braces ({w}, {name}, {land}…) are filled for the work they are written for.
//
//   # cistern: a water-wardens' cistern under a hill, where the springs were held.
//   @art water
//   @kind cave
//   @ground fell heath wood
//   @near river
//   @seen a square doorway in a hillside
//   @names water/keep, deep/pool
//   @danger 1
//   --- base
//     Place {w}_stair "the long stair" is room within {w}_site.
//   --- present frogs 2
//     Person {w}_frogs "frogs as big as dogs" at {w}_hall { Species frog. Numbers 3. }
//   --- present empty 1
export class WorkPlans {
  static parse(text: string): WorkPlan {
    const plan: Partial<WorkPlan> = { sections: [], names: [], ground: [], danger: 1 };
    let section: PlanSection | undefined;
    for (const line of text.split('\n')) {
      const head = /^#\s*([\w-]+):\s*(.*)$/.exec(line), field = /^@(\w+)\s+(.*)$/.exec(line);
      const start = /^---\s+(\w+)(?:\s+([\w-]+))?(?:\s+(\d+))?(?:\s+(if|unless)\s+(\w+))?\s*$/.exec(line);
      if (head && !section) { plan.id = head[1]; plan.about = head[2]; }
      else if (field && !section) { this.field(plan, field[1]!, field[2]!.trim()); }
      else if (start) {
        section = { group: start[1]!, option: start[2] ?? start[1]!, weight: Number(start[3] ?? 1), lines: [],
          ...start[4] === 'if' ? { when: start[5] } : start[4] === 'unless' ? { unless: start[5] } : {} };
        plan.sections!.push(section);
      } else if (section && line.trim() && !line.trim().startsWith('//')) { section.lines.push(line); }
    }
    if (!plan.id || !plan.art || !plan.kind || !plan.seen) { throw new Error(`Incomplete work plan ${plan.id ?? text.slice(0, 40)}`); }
    return plan as WorkPlan;
  }
  private static field(plan: Partial<WorkPlan>, name: string, value: string) {
    switch (name) {
      case 'art': plan.art = value; break;
      case 'kind': plan.kind = value; break;
      case 'ground': plan.ground = value.split(/\s+/) as Cover[]; break;
      case 'near': plan.near = value; break;
      case 'seen': {
        const looks = value.split('|').map(l => l.trim());
        plan.seen = looks[0];
        if (looks.length > 1) { plan.looks = looks; }
        break;
      }
      case 'forms': plan.forms = value.split('|').map(f => f.trim()); break;
      case 'danger': plan.danger = Number(value); break;
      case 'count': plan.count = Number(value); break;
      case 'great': plan.great = value === 'yes'; break;
      case 'lair': plan.lair = value; break;
      case 'names': plan.names = value.split(',').map(p => p.trim()); break;
      case 'declines': {
        const colon = value.indexOf(':');
        plan.declines = { ...plan.declines, [colon < 0 ? value : value.slice(0, colon).trim()]:
          colon < 0 ? '' : value.slice(colon + 1).trim() };
        break;
      }
      default: throw new Error(`Unknown work plan field @${name}`);
    }
  }
  // The sections a work is built from: the base and the outside, and one chosen of each other group, of the
  // sections whose conditions its values meet. A group that is its own option ("--- depths") is always written, as a
  // template's is (KyrTemplates.choose), and draws nothing: a draw spent on it would be every later group's too.
  static choose(plan: WorkPlan, key: string, values: Record<string, string> = {}): PlanSection[] {
    const draw = new Draw(key), groups = [...new Set(plan.sections.map(s => s.group))];
    return groups.flatMap(group => {
      const options = plan.sections.filter(s => s.group === group && (!s.when || values[s.when])
        && (!s.unless || !values[s.unless]));
      if (options.every(s => s.option === group)) { return options; }
      return [draw.weighted(options.map(o => [o, o.weight] as const))];
    });
  }
  // A section's lines with the work's values in place of its placeholders. Braces around anything else are Kyr's
  // own references, left as they are: "{{w}_hall}" is written "{w3_hall}", the hall's name when it is read. A value
  // goes in as words: its quotes, backslashes and braces escaped (they went into a quoted Kyr string as they were: the
  // architecture review's M3).
  static fill(lines: string[], values: Record<string, string>): string[] {
    return lines.map(line => line.replace(/\{([a-z]+)\}/g, (whole, name: string) => values[name]?.replace(/["\\{}]/g, '\\$&')
      ?? whole));
  }
  // The same as the country's declarations, made as values from the plan's Kyr read once with its placeholders as
  // holes (ModuleSource.filled; OR-1900), where they can be: for a work's lines as its region writes them.
  // (A plan puts nothing in as it is: "{!name}" is its text.)
  static declared(lines: string[], values: Record<string, string>, plan: string): string[] {
    const filled = this.fill(lines, values);
    return lines.some(l => l.includes('{!')) ? filled
      : ModuleSource.filled(lines, values, filled, { generator: `work ${plan}`, construct: 'template' });
  }
}
