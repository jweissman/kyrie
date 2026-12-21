# The archive

Documents taken out of the tree because they are outdated, their still-true content carried elsewhere (the owner, 28
December 2026: "purge, prune and archive the docs pretty aggressively, as long as it's definitively outdated and the
actual info is captured _somewhere_"). Each is read at the git tag `docs-archive-2026-12-28`, the documentation as it
stood before the consolidation:

    git show docs-archive-2026-12-28:<path>
    git ls-tree -r --name-only docs-archive-2026-12-28 -- <folder>

A citation of an archived document is written `<path> (archived: docs-archive-2026-12-28)`, never as a link.
`bun scripts/doc-links.ts` (held by test/small/doc-links) checks every such citation against the list below, and that
nothing listed is still in the tree. Each line names a path (a folder ends in "/", and stands for every file under it)
and where its still-true content now lives.
