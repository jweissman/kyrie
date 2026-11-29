# Studio: the author's mode, for agents

Studio is the mono player with an author's mode (OR-3820; the owner, 29 November: "an evolution of the Mono player to
have editable conversations and prose"). It plays the same engine rows through the page's own host, and says where
every line and row came from. A line opens to its source, and an edit is a draft, seen in the scene at once. A draft
is saved only through a guard, into a worktree of Studio's own. This page is for an agentic author driving it through
its MCP server.

## Start the server

```
bin/kyrie studio mcp --session <name>
```

The server speaks MCP over stdio, one JSON-RPC message a line. `<name>` names the session's own worktree (lower case,
digits and `-`). It reads its sources (data/, and the TypeScript of src/ and web/engine) from the checkout it is
started in, which it never writes. Registered with Claude Code:

```
claude mcp add kyrie-studio -- bin/kyrie studio mcp --session mend-owain
```

## The tools

| Tool | Does |
|---|---|
| `start` | Begins a life as the page begins one: `seed` (iscoed), `origin` (drove), `opening` (none), `as` (race/calling/Name), or an authored `campaign` manifest. About ten seconds: the world is drawn. |
| `act` | Does what a row offers, by its command (`drove__owain#talk`, `talk_to(drove__owain)`) or its words as shown. |
| `travel` | Sets out for a place by its id, leg by leg, as the page's map does: a jump to a scene. |
| `frame` | The scene as it stands. Every line told and every row offered, each sentence with where its words were written. |
| `find` | Where a line's words were written: each sentence's file, line and offset (`@at`), its holes, and the whole string. |
| `draft` | New words, seen at once. Give `file` and `at` (from `find`) with the whole string's new `words`; or a `line` (a sentence as told) and the `words` to put in its place. |
| `drafts` | The drafts held; `drop` lets one go (its id) or all. |
| `check` | The guard's checks on the drafts, nothing kept. |
| `save` | The drafts saved through the guard: one commit in the session's worktree, or refused with why. |
| `export` | The drafts as a patch (git's unified form), written nowhere. |

A source is marked in one of these ways:

- `[kyr data/…/situation.kyr:61 @7515]`: a Kyr module.
- `[template data/generation/town/afoot.kyrt:11 @…]`: a Kyr template.
- `[table data/generation/scenes/foundings.json:51 @… holes {name}=Porthalen]`: a table.
- `[typescript …, read only]`: a TypeScript writer. Such a line cannot be drafted.

A writer's line made of an author's words names them (`of the customs-house: …situation.kyr:21`), and those words can
be drafted. A row whose words a writer made from its act says the act's words (`the act's words: "Ask Owain how many
head came down"`) and traces those.

## A draft, seen at once

A draft lives in memory. The game is taken up from just before the last act, with the draft's words in its world (the
host's own checkpoint and resume, the page's save and load), and that act is done again. The scene after it, and what
the act told, are then in the draft's words; earlier lines keep the words they were told in. This takes one to two
seconds. Nothing is written to disk.

Holes stay holes: `{town}` and `{practitioner}` are filled as the generator filled them. A template's or a table's
draft may use only the holes its generator fills. A Kyr module's braces may also name what the module declares
(`{owain}`); its lint holds that.

## The guard

`save` writes into the session's worktree (`/var/tmp/kyrie/studio-<session>`, under KYRIE_WORKTREES). The worktree is
made at the first save by `scripts/machine/worktree.sh`, on its own branch `studio-<session>`. A save is refused:

- **target:** for any target but that worktree (the owner's checkout, another builder's worktree, the checkout Studio
  reads from), and for a file outside it;
- **source:** where the words have moved since they were drafted;
- **parse:** where a touched module no longer reads (a template's words outside its strings must not change);
- **lint:** where `bin/kyrie lint --module <file>` fails, for example a name in braces the module does not declare;
- **fmt:** where `bin/kyrie kyr fmt --check` would change the file (when the base has the formatter);
- **ratchets:** where a prose ratchet of test/small breaks: answer-length, clause-load, empty-words, speech-prose,
  prose-lint.

A refused save puts the worktree's files back as they were. An accepted one is one commit of the touched files, and
`web/bundles.generated.json` written again where the page bundles the file. Landing that branch is the lead's.

## Where it stands

- **Census.** `bun scripts/studio-census.ts` traces the golden walk's words. On 29 November: 441 sentences, 303 an
  author can open (200 Kyr, 56 template, 47 table) and 138 TypeScript. Of those 138, 112 were composed by a writer
  that holds no sentence whole, such as "To the customs-house" or "Kynes, the innkeeper, is here."
- **Text, not declarations.** Provenance is traced by text, within the files the checkout holds, and ambiguity is
  counted (`+n alike`). A declaration-exact trace, in which the engine says which Observe or Topic told a line, is
  wanted (OR-3824).
- **Templates read once.** A draft of a generation template that the engine imports as text
  (data/generation/town/*.kyrt) reaches what is already placed, but not a town drawn after it. Start again after a
  save to see it everywhere.
- **The page.** The page's own author's mode, a line opened in place on the painted page, is OR-3822.
