import { Build } from './build';
import { PlayCensus } from '../../src/presentation/play-census';

// What the page says of a failure (an engine's refusal, a life that could not be begun): never the engine's literal
// error outside a dev build (the owner, 30 November:
// doc/architecture/rca/2026-11-30-ambiguous-command.md (archived: docs-compact-2026-12-28)), only the engine's own
// words for an act refused (PlayCensus.cannot). A dev build (an author's preview, ?dev's) says it whole.
export class Failure {
  static said(error: unknown, dev: boolean = Build.dev): string {
    return dev ? error instanceof Error ? error.message : String(error) : PlayCensus.cannot;
  }
}
