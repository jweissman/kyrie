# Publishing Kyr on GitHub Pages

Kyr's browser reader is published at **https://jweissman.github.io/kyrie/** by the workflow
`.github/workflows/pages.yml`, on every push to `main`. `?world=<seed>` starts a generated world directly.

## What the workflow does

1. Checks out kyrie. The two packages it is built against, `deem` and `languages`, are pinned by commit in
   `package.json` and installed from the lockfile (see [verification.md](verification.md)); both are public, so no
   token is needed.
2. Installs, runs three quick tests that cover what the site depends on (`play-session`, `save-codec`,
   `frontier`), and builds the site with `bun run web:build` into `site/` (about 7 MB).
3. Uploads `site/` as the Pages artifact and deploys it.

Until 2026-10-22 every run failed at `bun install`: the `languages` package was never checked out, and one of the
tests the workflow named no longer existed. Both are fixed, and the build was also reproduced from fresh clones of
all three repositories. The first successful deploy was of 7c83327.

## Two channels: the release and next

The owner, 4 December: nothing is released unless beta's readiness reads at least 80 and the smoke passes, so that a
red main or a page broken for a day never reaches the player. One site holds two channels:

- **The root** is the release: the commit the `release` tag names, built as it was. Without a tag it is main, as before.
- **/next/** is main at every deploy, for the lead, the builders and cold play.
- **The promote job** runs after both smokes pass. It reads the readiness the tree holds (`bun scripts/health/page.ts
  --gate 80`, from doc/architecture/health.json, written nightly). Where the gate passes, it moves `release` to the
  commit and runs Pages again, which publishes it at the root. Where it does not, the root stays.
- **Saves are kept apart** (web/reader/channel.ts): under /next/ every name the page keeps in the browser carries
  `.next`, since there is no save-compatibility promise between versions. The parse cache is shared, keyed by what it
  parsed.

To hold the root at a release, tag it: `git tag release <sha> && git push origin refs/tags/release`. To release by
hand, move the tag the same way and run Pages (`gh workflow run Pages --ref main`).

## Checked on the published site

At iPad size (820×1180, touch, an iPad user agent) on 2026-10-22, against the deploy of 7c83327, and again against
the deploy of 82f62fe:

- the title page is ready in 1.5–1.6 s, and a generated world (`?world=a1`) is drawn and started in 2.2 s;
- the first move takes about a quarter of a second; no page errors;
- after a reload, the title offers to continue where the company was (the game kept in the browser, packed).

Against the deploy of 12c87a9 (2026-10-23, Mission 11's book), at 820×1180 and 1180×820:

- the title page is ready in 1.2–1.5 s;
- a generated world (`?world=a1`) is drawn and started in 2.8 s;
- the first move takes about a quarter of a second, and there are no page errors;
- the four origins a1 holds are offered, and the book's groups (Speak, Go, Set out, Yourself) are served.

This is Chromium with touch emulation, not Safari on an iPad: the gestures, Safari's own storage limits and its
text rendering still want a real device.

## Trying a build on an iPad before it is published

Build the site and serve it on the local network:

```
bun run web:build
bunx serve site            # or: python3 -m http.server --directory site 8080
```

Then open `http://<this machine's address>:<port>/` on the iPad (the reader is the site's index page).
