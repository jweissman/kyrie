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

## One site, main at its root

The owner, 6 December: the only playtester should always see the latest, so the site is main at every deploy, at its
root. The two-channel arrangement of 4 December (a `release` tag at the root, moved only when readiness read 80, and
/next/ following main) is retired: the gate had never passed, the root sat on an old build, and two copies at one URL
doubled the build and confused. Readiness is reported per gate (scripts/health/page.ts), not used to hold the deploy.
A second channel returns only once a gate has passed and a release is worth freezing. web/reader/channel.ts stays, a
no-op at the root, keeping a /next/ game's saves apart should that channel return.

After each deploy the smoke job opens /health.html in Chromium and reads its verdict (scripts/health-smoke.ts).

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
