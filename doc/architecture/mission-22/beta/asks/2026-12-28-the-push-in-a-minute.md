# The SRD branch, the toast's words, a plain page for man, woman or other, and the push in a minute (28 December)

Verbatim, the owner's message of the evening, while the village's red specs were being mended.

> Interesting material if you might want to think about assigning an agent to integrate SRD work `srd-path-1228`
>
> Stray thoughts
> - The toast line should never say "+1 gold" -- always "You [find/earn/gain/etc] 10 gold"
> - Maybe the 'cosmic' background should be for _every_ page in the painted creation flow; but in any case, I really
>   think gender select (man/woman/other) should be a very simple screen -- basically just those three as large cards? I
>   was imagining that even the menu action item could 'hide' beneath a little folding arrow so that we could present the
>   screen as plainly as possible. But just an idea
> - It doesn't really help that we have a fast push lane if we still gate all batches on a full CI push and some of the
>   nightly? (Incidentally we should move anything out of nightly that we run on a different cadence -- there should be a
>   'manual' workflows kind of on-demand queue we could use instead. Nightly should just be last night's runs) -- but in
>   any case we should spend some time thinking about inner loop, quarantining flaky tests, cheapening or retiring tests
>   that are too painful to keep in their current form, but in general migrate anything to nightly that's keeping push
>   checks running any longer than 1m or so. We end up DDOSing ourselves because every branch fires off tens of github
>   jobs which we have a narrow queue of
