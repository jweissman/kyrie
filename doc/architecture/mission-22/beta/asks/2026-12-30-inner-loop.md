# The inner loop: typechecking in less memory, and fewer hours of tests (the owner, 30 December)

Verbatim, after the machine had gone down with three censuses, a typecheck, a lint and specs on it at once:

> It seems maybe worthwhile to stick an agent purely on "inner loop" -- ie working out how we can make typechecking take less mem (the "obvious" track to me is finishing package-splitting since tsc/tsgo can use the package boundary!) or how to make heavy spec runs lighter (some of this could be cheapening tests but also just deprecating duplicative or vacuous specs, pruning low-value ones overall etc)

On hearing that the suite's kept times come to sixteen hours:

> We have _sixteen hours_ of tests??

> I'm tempted to say that might be _too_ much testing

> Or at least our test load could be much more economically distributed across features/regressions/things we actually care about. I'm curious whether just co-locating tests into packages would help (in theory that could let us cache results in a similar way as long as their deps haven't changed etc)

Ruled on in DR-640; rows OR-13820 to OR-13828 (doc/features/VI-platform/testing.feature).
