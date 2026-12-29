import { AtlasRead, type Atlas } from '../src/presentation/atlas-read';
import { PresentationResources } from '../src/ports/presentation-resources';

declare const KYRIE_ATLAS: string | undefined;

// The setting's Atlas as this script's build read it (SiteBuild), given once the setting is installed: read from its
// text by the page as its first frame was drawn and by the engine as it told it, it had been a twentieth of each, and
// the only text either parsed (OR-13480). A spec's script, which no build made, has none, and reads its own.
export class BuiltAtlas {
  static given(): void {
    if (typeof KYRIE_ATLAS !== 'string') { return; }
    AtlasRead.given(PresentationResources.atlas(), JSON.parse(KYRIE_ATLAS) as Atlas);
  }
  // As a build writes it.
  static written(): string { return JSON.stringify(AtlasRead.of(PresentationResources.atlas())); }
}
