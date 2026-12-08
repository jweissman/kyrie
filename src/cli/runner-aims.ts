import type { Screen } from '../presentation/screen-types';
import { Typography } from '../presentation/typography';
import type { Aim } from './runner';

// The aims as the runner lists them: each by its id and plain words, its story's title, and the one followed said
// so, with how far it has come where it counts (AimProgress: "5 of 20", OR-8040).
export class RunnerAims {
  static of(screen: Screen): { aims?: Aim[] } {
    return screen.aims?.length ? { aims: screen.aims.map(a => ({ id: a.id, text: Typography.plain(a.text),
      ...a.story ? { story: a.story.title } : {}, ...a.followed ? { followed: true as const } : {},
      ...a.followed && a.progress ? { progress: a.progress } : {} })) } : {};
  }
}
