import { z } from 'zod';
import { Creation } from '../../../web/engine/creation';
import { EngineCreation, type CreationState } from '../../../web/engine/engine-creation';
import { NodeBundleSource } from '../../campaign/node-bundle-source';
import { CountryDesigns, type CountryDesign } from '../../world/country-design';
import { WorldDrawings } from '../../world/world-drawings';

const step = z.enum(['you', 'sign', 'standing', 'calling', 'specialty', 'minor', 'before', 'trade', 'perk',
  'card', 'presenting', 'name', 'drawn', 'learn', 'instead', 'weapon', 'place', 'to', 'back', 'onward', 'roll']);
const choices = z.array(z.strictObject({ step, value: z.string().max(80) })).max(40);
const name = new RegExp(String.raw`^[^{}"\\/\x00-\x1f\x7f-\x9f]+$`);
type Choice = z.infer<typeof choices>[number];

export class PlayCreation {
  static readonly choices = choices;
  static async make(seed: string, country: CountryDesign | undefined, choices: Choice[]) {
    const refused = country && CountryDesigns.refused(country);
    if (refused) { throw new Error(`Invalid country: ${refused}`); }
    if (country?.adventures) {
      const drawing = await WorldDrawings.of(seed, NodeBundleSource.shared, CountryDesigns.ask(country));
      const unplaced = CountryDesigns.unplaced(country, drawing);
      if (unplaced) { throw new Error(`Invalid country: ${unplaced}`); }
    }
    const setting = await new Creation().generate(seed, country, NodeBundleSource.shared);
    const engine = new EngineCreation();
    engine.begun(setting, { campaign: Creation.generated, seed, terrain: setting.terrain });
    this.replay(engine, choices);
    return engine;
  }
  static replay(engine: EngineCreation, choices: Choice[]): void {
    for (const choice of choices) { this.choose(engine, choice); }
  }
  private static choose(engine: EngineCreation, choice: Choice) {
    const state = engine.state(), { step, value } = choice;
    if (step === 'to') {
      const offered = value === 'learn' ? !!state.learn
        : value !== 'instead' && state.steps.some(s => s.id === value);
      if (!offered) {
        throw new Error(`Creation step not offered: ${value}`);
      }
    } else if (step === 'back') {
      if (!state.back) { throw new Error('No previous creation step'); }
    } else if (step === 'onward') {
      if (state.at === 'go') { throw new Error('Already at set out'); }
    } else if (step === 'roll') {
      if (!state.steps.find(s => s.id === state.at)?.roll) { throw new Error('No draw offered at this step'); }
    } else if (step === 'weapon') {
      if (!engine.details().weapons.some(w => w.id === value)) { throw new Error(`Weapon not offered: ${value}`); }
    } else if (step === 'place') {
      const qualities = engine.details().qualities, pair = value.split(':');
      if (!qualities || pair.length !== 2 || !pair[0] || !pair[1] || pair[0] === pair[1]
        || !Object.hasOwn(qualities, pair[0]) || !Object.hasOwn(qualities, pair[1])) {
        throw new Error('Choose two different rolled qualities');
      }
    } else {
      const current = state.steps.find(s => s.id === state.at);
      if ((state.at !== step && !(step === 'drawn' && state.at === 'name')) || !current) {
        throw new Error(`Creation is asking ${state.at}, not ${step}`);
      }
      if (step === 'name' && current.write) {
        if (!value.trim() || value.length > 40 || !name.test(value)) {
          throw new Error('Invalid character name');
        }
      } else {
        const card = current.cards.find(c => c.id === value);
        if (!card || card.shut) { throw new Error(`Creation choice not offered: ${value}`); }
      }
    }
    const after = engine.choose(step, value);
    if (step === 'name' && after.member.name !== value.trim()) { throw new Error('Character name is already held'); }
  }
  static async preview(input: { seed: string; country?: CountryDesign; choices?: Choice[] }) {
    const choices = input.choices ?? [], engine = await this.make(input.seed, input.country, choices);
    const state = engine.state();
    return { world: input.seed, ...input.country ? { country: input.country } : {},
      ...this.shown(state), details: engine.details(),
      start: { world: input.seed, ...input.country ? { country: input.country } : {},
        creation: { choices } } };
  }
  private static shown(state: CreationState) {
    const step = state.steps.find(s => s.id === state.at);
    return { at: state.at, on: state.on, back: state.back, member: state.member, origin: state.origin,
      learn: state.learn,
      life: state.life, steps: state.steps.map(s => s.id),
      ...step ? { question: { id: step.id, ask: step.ask, chosen: step.chosen, drawn: step.drawn,
        write: step.write, roll: step.roll,
        cards: step.cards.map(c => ({ id: c.id, name: c.name, line: c.line, shut: c.shut })) } } : {} };
  }
}
