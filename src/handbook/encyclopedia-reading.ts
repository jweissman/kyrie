// An entry asked for by the address (?entry=species-dragon) read as its own article: the chapter it is read out of is
// never shown first. Found by its id among the entries and the table's rows alone, the article first: an id may be
// borne by a group too (the dragons' group and the dragon, species-dragon) or by a thing told twice (a mail kept in its
// table and among the things of power), and the first of them by the page's order had been the group, the chapter
// then shown from its head with the entry asked for nowhere in view (the owner, 24 December: "the encyclopedia's TOC
// and entry links seemed broken").
export class EncyclopediaReading {
  static readonly script = `
const EncyclopediaReading = {
  find(id) {
    if (!id) { return null; }
    const all = [...document.querySelectorAll('#' + CSS.escape(id))];
    return all.find(el => el.matches('article.entry')) || all.find(el => el.matches('tr.item')) || null;
  },
  read(entry) {
    const layout = document.getElementById('book'), chapter = layout?.querySelector('h1');
    const find = new URLSearchParams(location.search).get('find');
    const turns = EncyclopediaIndex.turns(entry, find), margin = EncyclopediaIndex.margin(entry, find);
    const comparison = this.compare(entry, find);
    const article = entry.matches('article.entry') ? entry : this.row(entry);
    const title = article && article.querySelector('h3');
    if (!layout || !chapter || !title) { return false; }
    document.title = title.textContent + ' · ' + document.title;
    const heading = document.createElement('h1');
    heading.append(...(title.querySelector('a.entry-name') || title).childNodes);
    title.replaceWith(heading);
    this.setType(article, entry.id);
    const back = document.createElement('a'), line = document.createElement('p');
    back.href = find ? '?' + new URLSearchParams({ find }) : location.pathname + '#' + encodeURIComponent(entry.id);
    back.textContent = find ? 'Back to results' : 'Back to ' + chapter.textContent;
    line.append(back);
    const main = document.createElement('main'), kind = article.querySelector(':scope > .kind');
    if (kind) { heading.after(kind); }
    main.className = 'reading';
    main.append(line, article);
    if (comparison) { main.append(comparison); }
    if (turns) { main.append(turns); }
    const spread = document.createElement('div');
    spread.className = 'reading-spread';
    if (margin) { spread.append(margin); }
    spread.append(main); layout.replaceWith(spread);
    return true;
  },
  setType(article, id) {
    const plate = article.querySelector(':scope > img.painting'), facts = article.querySelector(':scope > .statblock');
    if (id.startsWith('tongue-')) { article.classList.add('lexicon'); }
    if (plate && facts) {
      const study = document.createElement('div');
      study.className = 'illustrated-study'; plate.before(study); study.append(plate, facts);
    } else if (facts && !article.querySelector('.scroll') && article.textContent.length < 1000) {
      const matter = document.createElement('div'), account = document.createElement('div');
      matter.className = 'short-account';
      while (facts.nextElementSibling) { account.append(facts.nextElementSibling); }
      facts.before(matter); matter.append(facts);
      if (account.childElementCount) { matter.append(account); }
    }
  },
  compare(row, find) {
    if (!row.matches('tr.item') || !row.closest('#weapons, #armour')) { return null; }
    const rows = EncyclopediaIndex.adjacent(row), at = rows.indexOf(row), start = Math.max(0, Math.min(at - 2, rows.length - 5));
    if (at < 0 || rows.length < 2) { return null; }
    const wrap = document.createElement('div'), table = document.createElement('table'), body = document.createElement('tbody');
    const title = table.createCaption(); title.textContent = EncyclopediaIndex.group(row);
    const head = row.closest('table').tHead.cloneNode(true); table.append(head, body);
    for (const peer of rows.slice(start, start + 5)) {
      const copy = peer.cloneNode(true); copy.removeAttribute('id');
      const label = copy.cells[0].querySelector('a');
      if (peer === row) { copy.className = 'compared'; label.replaceWith(...label.childNodes); }
      else { label.href = EncyclopediaIndex.href(peer.id, find); }
      body.append(copy);
    }
    wrap.className = 'scroll comparison'; wrap.tabIndex = 0; wrap.setAttribute('role', 'region');
    wrap.setAttribute('aria-label', title.textContent + ' compared'); wrap.append(table); return wrap;
  },
  row(row) {
    if (!row.matches('tr.item')) { return null; }
    const article = document.createElement('article'), title = document.createElement('h3');
    const block = document.createElement('div'), facts = document.createElement('dl'), [name, ...values] = row.cells;
    const columns = row.closest('table').tHead.rows[0].cells;
    title.append(...name.childNodes);
    const link = title.querySelector('a');
    if (link) { link.replaceWith(...link.childNodes); }
    values.forEach((cell, i) => {
      if (!cell.textContent.trim()) { return; }
      const line = document.createElement('div'), term = document.createElement('dt'), value = document.createElement('dd');
      term.textContent = columns[i + 1].textContent;
      value.append(...cell.childNodes);
      line.append(term, ' ', value);
      facts.append(line);
    });
    block.className = 'statblock'; facts.className = 'lines';
    block.append(facts);
    article.className = 'entry';
    article.append(title, block);
    return article;
  }
};
`;
}
