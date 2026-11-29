import { buildSetting, Generator, Template } from 'deem';
import { Draw } from './land/draw';
import { KyrTemplates } from './kyr-template';
import text from '../../data/generation/scenes/mathematical-traces.kyrt' with { type: 'text' };
import data from '../../data/generation/scenes/mathematical-traces.json';

// Ordinary mathematical remains, keyed by site, yield portable research rather than a wonder mark.
export class MathematicalTraces {
  private static readonly setting = buildSetting(data.tables, data.templates);
  static readonly template = KyrTemplates.parse(text);
  static lines(seed: string, room: string, id: string): string[] {
    const runtime = Template.bootstrapDeem({ seed: Draw.seed(seed) }, this.setting);
    const value = Generator.gen('mathematicalTrace', { __setting: this.setting, __deemRuntime: runtime });
    if (Array.isArray(value)) { throw new Error('Expected a single generated Mathematical trace'); }
    const { chance, name, seen, read } = value;
    if (typeof chance !== 'number' || !Number.isInteger(chance) || chance < 1 || chance > 20
      || typeof name !== 'string' || typeof seen !== 'string' || typeof read !== 'string'
      || !name.trim() || !seen.trim() || !read.trim()) {
      throw new Error('Invalid generated Mathematical trace');
    }
    if (chance < 17) { return []; }
    const q = JSON.stringify;
    return KyrTemplates.group(this.template, 'trace', { id, room, name: q(name), seen: q(seen), read: q(read),
      resolve: q(`Resolve ${name}`),
      unresolved: q('The line does not resolve. Its missing interval is not an invitation to complete it.') },
    'mathematical-traces');
  }
}
