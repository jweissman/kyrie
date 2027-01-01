import type { Band, BandSource } from './source';
import { Written } from './written';
import type { Change } from 'kyr-lang';

// Who of a band has a point of a quality to spend: nobody who is down.
export class Qualities implements BandSource {
  readonly where = 'improvable';
  readonly writes = ['improvable'];
  readonly creature = ['hp', 'advances'];
  of({ members, scope }: Band): Change[] {
    return members.map(c => Written.held('improvable', c.state.hp > 0 && (c.state.advances?.qualities ?? 0) > 0,
      scope.references.get(c.id)!));
  }
}
