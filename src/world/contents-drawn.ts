import { buildSetting, Generator, Template, type DeemValue } from 'deem';
import data from '../../data/generation/scenes/contents.json';
import { Draw } from './land/draw';

export type Row = Record<string, DeemValue>;
// What is drawn for one thing, one draw after another from the one seed that its name gives it.
export class ContentsDrawn {
  private static readonly setting = buildSetting(data.tables as never, data.templates as never);
  private readonly runtime: ReturnType<typeof Template.bootstrapDeem>;
  constructor(name: string, private readonly at: Record<string, string>) {
    this.runtime = Template.bootstrapDeem({ seed: Draw.seed(`contents:${name}`) }, ContentsDrawn.setting);
  }
  of(template: string, more: Record<string, string> = {}): Row {
    return Generator.gen(template, { ...this.at, ...more, __setting: ContentsDrawn.setting,
      __deemRuntime: this.runtime } as never) as Row;
  }
}
