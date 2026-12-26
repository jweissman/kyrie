// A chapter's named entries, drawn from its articles and table rows. Links carry the reader's place back to the index.
export class EncyclopediaIndex {
  static readonly script = `
const EncyclopediaIndex = {
  name(el) { return (el.querySelector('h3 a.entry-name') || el.cells?.[0])?.textContent.trim() || ''; },
  href(id, find) {
    const params = new URLSearchParams({ entry: id });
    if (find) { params.set('find', find); }
    return '?' + params;
  },
  group(el) { return el.closest('.sec')?.querySelector(':scope > :is(h2,h3,h4)')?.textContent.trim() || ''; },
  entries(layout) {
    const seen = new Set(), entries = [];
    for (const el of layout.querySelectorAll('article.entry[id], tr.item[id]')) {
      if (seen.has(el.id)) { continue; }
      const name = this.name(el);
      if (!name) { continue; }
      seen.add(el.id);
      entries.push({ id: el.id, name, key: name.toLowerCase(), group: this.group(el), words: el.textContent.toLowerCase() });
    }
    return entries;
  },
  bind(input, layout, initial) {
    const results = layout.querySelector('#chapter-results'), empty = layout.querySelector('#nothing');
    let entries;
    const show = () => {
      const find = input.value.trim(), q = find.toLowerCase();
      layout.classList.toggle('searching', !!q);
      results.replaceChildren();
      if (q) {
        entries ||= this.entries(layout);
        const rank = r => r.key === q ? 0 : r.key.startsWith(q) ? 1 : r.key.includes(q) ? 2 : 3;
        for (const r of entries.filter(r => r.words.includes(q)).sort((a,b) => rank(a) - rank(b))) {
          const li = document.createElement('li'), link = document.createElement('a'), kind = document.createElement('small');
          link.textContent = r.name; link.href = this.href(r.id, find); kind.textContent = r.group;
          li.append(link, kind); results.append(li);
        }
      }
      empty.hidden = !q || !!results.childElementCount;
    };
    input.value = initial || ''; show();
    input.addEventListener('input', show);
  },
  adjacent(entry) {
    const group = entry.closest('tbody, .sec');
    if (!group) { return []; }
    return [...group.querySelectorAll('article.entry[id], tr.item[id]')]
      .filter(el => el.closest('tbody, .sec') === group && this.name(el));
  },
  margin(entry, find) {
    const group = entry.closest('.sec'), siblings = this.adjacent(entry), at = siblings.indexOf(entry);
    if (!group || siblings.length < 2 || at < 0) { return null; }
    const margin = document.createElement('aside'), list = document.createElement('ol');
    const details = document.createElement('details'), summary = document.createElement('summary');
    const section = this.group(entry), name = document.createElement('span');
    name.textContent = section; summary.append(name);
    const nav = document.createElement('nav'); nav.setAttribute('aria-label', section);
    const start = Math.max(0, Math.min(at - 3, siblings.length - 7));
    for (const el of siblings.slice(start, start + 7)) {
      const li = document.createElement('li'), a = document.createElement('a');
      a.textContent = this.name(el); a.href = this.href(el.id, find);
      if (el === entry) { a.setAttribute('aria-current', 'page'); }
      li.append(a); list.append(li);
    }
    const all = document.createElement('a'); all.href = location.pathname + '#' + encodeURIComponent(group.id);
    all.textContent = 'All ' + siblings.length + ' entries'; all.className = 'section-link';
    nav.append(list, all); details.append(summary, nav); details.open = matchMedia('(min-width: 960px)').matches;
    margin.className = 'reading-margin'; margin.append(details); return margin;
  },
  turns(entry, find) {
    const siblings = this.adjacent(entry);
    const at = siblings.indexOf(entry), nav = document.createElement('nav');
    nav.className = 'page-turns'; nav.setAttribute('aria-label', 'Entries in this section');
    for (const [step, rel, label] of [ [-1, 'prev', 'Previous'], [1, 'next', 'Next'] ]) {
      const el = siblings[at + step]; if (at < 0 || !el) { continue; }
      const a = document.createElement('a'), small = document.createElement('small');
      a.href = this.href(el.id, find); a.rel = rel; small.textContent = label;
      a.append(small, this.name(el)); nav.append(a);
    }
    return nav.childElementCount ? nav : null;
  }
};
`;
  static readonly css = `
#chapter-results { list-style: none; padding: 0; margin: 0; }
#chapter-results li { border-bottom: 1px solid var(--hair); padding: 6px 0; }
#chapter-results a { display: block; color: var(--ink); font: 500 20px/1.3 var(--told); }
#chapter-results small, .page-turns small { display: block; font: 400 14px/1.4 var(--do); color: var(--dim); }
.layout.searching { display: block; max-width: 46rem; margin-inline: auto; }
.layout.searching .toc { position: static; max-height: none; }
.layout.searching :is(.chapter-text, #chapter-contents, .chapter-intro) { display: none; }
.page-turns { display: flex; gap: 1rem; clear: both; border-top: 3px double var(--rule); margin-top: 32px; }
.page-turns a { flex: 1; min-width: 0; padding: 12px 0; }
.page-turns [rel=next] { text-align: right; }
@media (max-width: 1024px) {
  .layout:not(.searching) { grid-template: "head" auto "toc" auto "intro" auto "text" auto / minmax(0, 1fr); row-gap: 12px; }
  .layout:not(.searching) .chapter-head { display: contents; }
  .chapter-head .chapter-name { grid-area: head; }
  .chapter-head .chapter-intro { grid-area: intro; }
}
`;
}
