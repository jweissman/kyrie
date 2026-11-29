import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FeatureMap } from '../../scripts/feature-map';
import { FeatureMapPage } from '../../scripts/feature-map-page';

// The feature map as a page (OR-2102; the owner, 28 November: "good information but hardly human readable"), published
// beside the lookbook: drawn from the same data as the markdown (FeatureMap.data), every capability of the tree on it,
// at the site's build, so that it is never older than the register it is drawn from.
describe('the feature map\'s page', () => {
  const data = FeatureMap.data(), html = FeatureMapPage.html(data);
  it('draws every capability of the tree, each aspect, and the negative space', () => {
    const missing = FeatureMap.capabilities().filter(c => !html.includes(`data-capability="${c.id}"`)).map(c => c.id);
    expect(missing).toEqual([]);
    for (const a of data.aspects) { expect(html).toContain(`id="aspect-${a.n}"`); }
    expect(html).toContain('id="negative"');
    expect(html).toContain('data-theme="folio"');
  });
  // Fresh by its making: drawn at the site's build from the data as it is then (scripts/build-web.ts), never kept.
  it('is fresh: drawn by the site\'s build from the data as it is, its counts the data\'s', () => {
    expect(html).toContain(FeatureMapPage.counts(data));
    expect(html).toContain(`${data.counts.capabilities} capabilities`);
    const build = readFileSync(join(import.meta.dir, '../../scripts/build-web.ts'), 'utf8');
    expect(build).toContain('FeatureMapPage.html()');
    expect(build).toContain('LookbookSite.site(');
  });
});
