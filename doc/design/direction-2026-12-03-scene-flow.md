# Scene flow: where a page goes when it is done, and tables that choose

*3 December 2026. The owner: "We should get very specific and curious about how transitions work in this system. Do
you automatically go to the next doc separated by `---` when a scene is done unless interrupted? Where do you go when
you're done with a sequence? It all seems very ill-defined today. I would like to make this as easy for authors as
possible." And: "since Scene is largely markdown, why not permit expressing Deem tables in markdown? Then a scene could
say 'This happens, then roll on this table to see what comes next'. At first it could just be used to randomize scene
transitions." Held for the language slot (DIRECTION.md); this page is the design it starts from.*

## How it works today

- `---` only separates pages. A page (SCENE, SITUATION, EVENT, ENDING, CHAPTER, THING, PERSON) is a declaration of its
  own, offered or fired by its guards and its place; nothing follows a page because it is next in the file.
- The only explicit flow is a choice's `-> pageId` (Scene.ohm, `link`).
- A page that ends without one returns, silently, to the world: wherever the company stands and whatever it offers.
- Measured over every script on main (15 files, 169 pages: 30 scenes, 52 situations, 55 events, 13 endings, 7
  chapters, 4 things, 8 people): **no page uses a link at all**. Every transition in the corpus is carried by world
  state and guards.

So Scene is state-based (one relational world, guarded transitions, which is right and stays the only mechanical
truth), written in a form that reads as linear. An author reads a screenplay and writes rules; the gap is where the
confusion lives.

## The proposal: every page says where it goes

Four endings, each lowered to an ordinary Kyr transition. No second runtime.

| Ending | Means | Lowers to |
|---|---|---|
| `-> street-debts` | go to that page | the page's own transition, enabled at once |
| `-> next` | go to the page after this one in the file | the same, to the following page; a run of pages reads as a sequence only where an author asks |
| `-> back` | return to the world: the place and its offers | today's silent behaviour, said |
| `-> roll [Table]` | go where the named table sends | a keyed draw on the table, then its row's link |

A page whose ending is omitted is read as `-> back` while the corpus migrates, and the lint says so (a warning that
becomes an error once the corpus is migrated). Every link is a binding: it resolves to one page's identity or is a
precise error at its line (the binding-authority work, OR-700/1370/1371, comes first for exactly this reason).

## Tables written as markdown

```
SCENE the-cache at vault
*There is treasure here.*
DRAGON. Not so far, {{Protagonist.lastName}}.
-> roll [What the dragon does]

| What the dragon does | weight |
|---|---|
| -> dragon-bargains | 3 |
| -> dragon-attacks | 2 |
| -> dragon-sleeps | 1 |
```

- A markdown table whose first column heads its name is a Deem table of the file, lowered to Deem's table form
  (rows, `__weight`), so `deem browse` shows it and the same seed draws the same row.
- The draw is keyed by the page and the line (stable identity, AGENTS.md), never by a sequential stream.
- First use, transitions only: each row a link. Later, a row may be anything a line can be: prose, an act, a Mercy
  phrase, a Deem `Make` (OR-7348's "There is treasure here").
- A table may also be named from another file of the adventure, and from Kyr (`roll [Table]` as an expression), which
  is the start of "templates usable from Kyr on demand".

## Diagnostics

Each at its line: a page with no ending (once migrated); a link to no page; a `-> next` on the last page; a table row
that leads nowhere; a table named that the file does not hold; two pages a single `roll` can reach that are
unreachable otherwise (reported, not refused).

## Order

1. Binding for page and act references (the first binding family the flow needs).
2. Explicit endings, with `-> back` the migration default and the lint counting pages without one (a ratchet that
   only falls, like test/small/phrase-collisions).
3. Markdown tables for transitions.
4. Then, as the language plan has it: `once` / `done`, `with`, and price and consumption.

The success measure is the author's: a script read top to bottom says, at every page's end, where play goes.
