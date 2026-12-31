// The frame's regions outlined over a page drawn (OR-543: "the painting, the narrative, the menu column, the rail and
// the diamond"), as the page marks them: PageFrame's slots (data-slot; a slot that lays nothing out is outlined about
// what it holds), the Spectrum's painting and the painted page's diamond. A tool's overlay over the page, drawn after
// it, which changes nothing of it: neutral dashed lines and their names, no Atlas colour.
export class LookbookRegions {
  static readonly marks: [string, string][] = [['[data-slot="background"]', 'painting'],
    ['[data-region="painting"]', 'painting'], ['[data-slot="header"]', 'header'], ['[data-slot="narrative"]', 'narrative'],
    ['[data-slot="menu"]', 'menu'], ['[data-slot="rail"]', 'rail'], ['.scene-rail:not([data-slot])', 'rail (no slot)'],
    ['.lenses-mark', 'diamond']];
  static draw(page: Document) {
    page.querySelector('.lookbook-regions')?.remove();
    const layer = page.createElement('div');
    layer.className = 'lookbook-regions';
    for (const [selector, name] of LookbookRegions.marks) {
      for (const el of page.querySelectorAll<HTMLElement>(selector)) {
        const box = LookbookRegions.box(el);
        if (!box || box.width < 2 || box.height < 2) { continue; }
        const mark = page.createElement('div');
        mark.className = `lookbook-region region-${name.split(' ')[0]!}`;
        Object.assign(mark.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`,
          height: `${box.height}px` });
        mark.dataset.name = name;
        layer.append(mark);
      }
    }
    page.body.append(layer);
  }
  // Where it stands: its own box, or what it holds where it lays nothing out (display: contents).
  static box(el: HTMLElement): { left: number; top: number; width: number; height: number } | undefined {
    const own = getComputedStyle(el).display === 'contents'
      ? [...el.children].map(c => c.getBoundingClientRect()).filter(r => r.width && r.height)
      : [el.getBoundingClientRect()];
    if (!own.length) { return undefined; }
    const left = Math.min(...own.map(r => r.left)), top = Math.min(...own.map(r => r.top));
    const right = Math.max(...own.map(r => r.right)), bottom = Math.max(...own.map(r => r.bottom));
    return { left, top, width: right - left, height: bottom - top };
  }
}
