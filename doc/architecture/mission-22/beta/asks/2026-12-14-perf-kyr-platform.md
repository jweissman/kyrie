# The owner, 14 December (late afternoon): performance, Kyr's expressivity, the platform

Verbatim:

> - It seemed like we were close to landing some real performance gains, where do you think we stand with that?
> - How are we doing expressivity-wise with Kyr? Are we able to express new ideas that we couldn't before, or at least
>   address outstanding authoring concerns?
>   - Review the existing corpus for older/outdated mechanics and idiom, make sure everything is exemplary, transparent,
>     reasonable Kyr code
>   - Overall it would be nice to do a better job ergonomically -- saying "Assert" everywhere is clunky, why not "Let"
>     and save three characters? Unless there is some semantic difference here. In general our commands in Kyr feel
>     overlong and I wonder if even a slightly more streamlined parsing model would help acclerate things. But Kyr isn't
>     really the bottleneck right now I think
>   - It would be nice to start articulating a top-down idea of how Kyr creates a World -- there's some formal analysis
>     around this already, and we should let our architecture paths cohere and congeal but it would be nice to define,
>     "Okay, from a blank slate, here's how Kyr builds a World. These are the sorts of things you can do..." etc. Maybe
>     the authoring trail covers this to _some_ extent but this would be more like a language-side statement of
>     development intent (although still probably short of formal spec)
> - Is product-platform separation starting to become more tractable? Maybe we could think about lifting a narrow
>   `kyr-interpreter` if not the full `kyr-runtime` into packages? But we should probaly wait until cycles-zero

## Rows

- OR-8580: an effect said without its verb (the lead's call over "Let", below), by a codemod as today's forms were.
- OR-8581: how Kyr builds a World, from a blank slate: a language-side statement of intent.
- OR-8582: the corpus made exemplary: older mechanics and idiom found and modernised, the legacy count at zero.
- OR-8583: a narrow kyr-interpreter in packages, once the cycles are at zero.

## The lead's take on "Let"

There is a semantic reason to avoid it: in nearly every language *let* binds a name, and Kyr already binds names
(`?m` in a query, an act's parameters). `Let rung(bell)` would read as naming something, not as the world changing.
The bigger saving is to drop the verb: inside an effect block, a bare fact is what becomes so, `not` what stops being
so, and a measure takes its arithmetic (`On success { rung(bell). not lit(lamp). gold(actor) - 3. }`). The corpus
says Assert 14,569 times in its .kyr files and 2,922 in its scenes, Retract 2,163; the scene script already reads
closer to this. It is mechanical (a codemod and a grammar alternative, the old form kept until the corpus has moved),
and, as the owner says, not the bottleneck: filed P2.
