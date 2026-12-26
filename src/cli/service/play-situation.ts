import { z } from 'zod';
import { buildSetting, Generator, Template, type DeemValue } from 'deem';
import { Draw } from '../../world/land/draw';
import { NodeBundleSource } from '../../campaign/node-bundle-source';
import { OverlayBundleSource } from '../../campaign/overlay-bundle-source';
import type { PlaySession } from '../../session/play-session';
import data from '../../../data/adventures/the-long-man/relief/draws.json';

export type Situation = ReturnType<typeof PlaySituation.draw>;

export class PlaySituation {
  static readonly campaign = 'data/campaigns/the-long-man.campaign.json';
  static readonly root = 'data/adventures/the-long-man/relief/';
  static readonly choices = z.object({ id: z.literal('merrow_relief'),
    pressure: z.enum(['lean', 'indebted']).describe('Weights the private draw for food or wages'),
    deadline: z.enum(['ten', 'noon']).optional(), need: z.enum(['bread', 'wages']).optional() }).strict();
  static readonly preview = z.object({ seed: z.string().trim().min(1).max(100), situation: this.choices }).strict();
  private static readonly setting = buildSetting(data.tables as never, data.templates as never);

  static draw(input: unknown) {
    const { seed, situation } = this.preview.parse(input);
    const runtime = Template.bootstrapDeem({ seed: Draw.seed(seed + '/merrow_relief') }, this.setting);
    const context: Record<string, DeemValue> = { pressure: situation.pressure };
    const value = Generator.gen('relief', { ...context, __setting: this.setting,
      __deemRuntime: runtime }) as Record<string, unknown>;
    const { deadline, need } = this.choices.required().parse({
      deadline: value.deadline, need: value.need, ...situation });
    return { category: 'authorial' as const, campaign: this.campaign, seed, specified: situation,
      generated: ['deadline', 'need'].filter(k => !Object.hasOwn(situation, k)), deadline, need,
      source: 'the-long-man/relief/draws.json', crew: 'longman__folk', place: 'longman__green',
      stakes: 'The Hall hires the crew unless the company secures their help. The miller can still intervene.' };
  }

  // Only the installed, typed options can select an extension. No text from a participant is compiled as Kyr.
  static async install(session: PlaySession, setup: Situation): Promise<void> {
    const path = this.root + 'watch.json', base = NodeBundleSource.shared;
    const manifest = { version: 1, source: ['watch.kyr', setup.need + '.kyr', setup.deadline + '.kyr'],
      globals: ['party'], rules: ['world'] };
    const source = new OverlayBundleSource(base, { [path]: JSON.stringify(manifest) });
    await session.campaign.install({ id: 'relief', under: 'longman', bundle: source.resolve(path), begun: 0 }, source);
  }
}
