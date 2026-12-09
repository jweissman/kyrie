import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';

// The place's head keeps to the painting's side of the telling on a wide screen (OR-8307: in the hall of the bones its
// long line ran the head under the telling at 1280, "A fight: beyond you." over "1 level down"): the rule that keeps it
// there is the stronger of the two that set its width, so that the head's own ground, set later with max-width: 100%,
// never wins over it again.
describe('the place\'s head beside the telling', () => {
  const css = readFileSync('web/reader/rest.css', 'utf8');
  const wide = new RegExp('@media \\(min-width: 900px\\) and \\(orientation: landscape\\) \\{\\s*:root \\.shell\\.scene-full '
    + '\\.world-page\\.scale-scene > \\.world-bar \\.title-block \\{\\s*max-width: calc\\(100% - var\\(--panel-w\\) - 32px\\); \\}');
  it('keeps its width to the painting\'s side, more specific than its own ground\'s max-width', () => {
    expect(css).toMatch(wide);
    expect(css).toContain('.shell.scene-full .world-page.scale-scene > .world-bar .title-block { pointer-events: auto;');
  });
});
