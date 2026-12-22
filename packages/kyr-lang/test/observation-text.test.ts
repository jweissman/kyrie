import { expect, it } from 'bun:test';
import { ModuleParser, ModuleCompiler, ModuleWriter, World, ObservationText } from 'kyr-lang';

it('type-checks, scopes and renders numeric observations from authoritative state', () => {
  const source = `Module clocks "Clocks" { Kind place. Kind clock. Measure watch(clock).
    Entity yard: place "Yard". Entity clock: clock "Clock".
    Observe time at yard when true "The dial reads {watch(clock)}.". Goal false. }`;
  const module = ModuleParser.parse(source), compiler = new ModuleCompiler();
  compiler.validate(module);
  const world = new World(module).apply([{ kind: 'set', call: ModuleWriter.call('watch', 'clock'),
    value: ModuleWriter.number(12) }]);
  expect(ObservationText.render(module.observations![0]!.text, world)).toBe('The dial reads 12.');
  expect(ObservationText.scope('At {watch(clock)}', call => ({ ...call, args: ['other_clock'] })))
    .toBe('At {watch(other_clock)}');
  expect(() => compiler.validate(ModuleParser.parse(source.replace('{watch(clock)}', '{watch(yard)}'))))
    .toThrow('Invalid argument');
  expect(() => compiler.validate(ModuleParser.parse(source.replace('{watch(clock)}', '{unknown(clock)}'))))
    .toThrow('Unknown function');
});
it('says what someone is by their Role as the world stands, by what they are known as, or by their name', () => {
  const module = ModuleParser.parse(`Module inn "An inn" { Kind group. Relation freed(group). Relation masked(group).
    Entity hobb: group "Ezra Hobb, a carter". Entity nell: group "Nell". Entity goose: group "Dame, a goose in a crate".
    Entity lady: group "Ysmay, a dairymaid". Goal false. }`);
  module.entities[2]!.roles = [{ name: 'Dame, a goose let out', when: ModuleWriter.call('freed', 'goose') }];
  module.entities[3]!.roles = [{ name: 'the masked lady', when: ModuleWriter.call('masked', 'lady') }];
  const world = new World(module);
  expect(ObservationText.render('{Calling hobb} and {calling nell}: {calling goose}, {calling lady}', world, false))
    .toBe('A carter and Nell: a goose in a crate, a dairymaid');
  const later = world.apply([{ kind: 'assert', call: ModuleWriter.call('freed', 'goose') },
    { kind: 'assert', call: ModuleWriter.call('masked', 'lady') }]);
  expect(ObservationText.render('{calling goose}, {calling lady}', later, false)).toBe('a goose let out, the masked lady');
  expect(ObservationText.names('{calling hobb}')).toEqual(['hobb']);
});
