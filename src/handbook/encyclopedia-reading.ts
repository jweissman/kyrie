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
    const turns = EncyclopediaIndex.turns(entry, find);
    const article = entry.matches('article.entry') ? entry : this.row(entry);
    const title = article && article.querySelector('h3');
    if (!layout || !chapter || !title) { return false; }
    document.title = title.textContent + ' · ' + document.title;
    const heading = document.createElement('h1');
    heading.append(...(title.querySelector('a.entry-name') || title).childNodes);
    title.replaceWith(heading);
    const back = document.createElement('a'), line = document.createElement('p');
    back.href = find ? '?' + new URLSearchParams({ find }) : location.pathname + '#' + encodeURIComponent(entry.id);
    back.textContent = find ? 'Back to results' : 'Back to ' + chapter.textContent;
    line.append(back);
    const main = document.createElement('main'), kind = article.querySelector(':scope > .kind');
    if (kind) { heading.after(kind); }
    main.className = 'reading';
    main.append(line, article);
    if (turns) { main.append(turns); }
    layout.replaceWith(main);
    return true;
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
