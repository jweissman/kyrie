# The owner, 18 December (r4's first day): packages for cheaper tests, kyr-rules, and the inner loop

Verbatim ("A few thoughts, just things to capture -- nothing to respond to immediately, but would be good to make sure
any asks are captured as usual in the asks folder and that any specific items are processed into the regsiter"):

> - Concur there's no benefit in just "moving folders" but, actually formally separating packages for `kyr-interpreter`, `kyr-runtime`, `kyr-player` and so on would have additional benefits. We could cheapen tests and co-locate them at the appropriate level. We could even think about pure rules cases "differently" if it would help, ie have a completely upstream `kyr-rules` module that just only imports kyr and judges consqeuences, can import a settings ruleset and run quick verifications over it extremely cheaply. In general we need to avoid all but a tiny few tests being long e2es, even headless ones.
> - It would also be nice to focus on our inner loop -- making sure the quick tests and fast gates aren't just advertising. Again ordering and hierachizing and strategically cheapening tests could help. But we desperately need to move the lever back so that Kyr isn't the bottleneck -- these need to be small number of milleseconds tests, but maybe that's not plausible with bun's runtime. However, we _could_ spin up a play server so that cost is absorbed once per process anyway. Maybe that's creating two problems (how/when do you invalidate/reset things?) but at some point worth contemplating. Again it seems urgent to me that we have faster ways to verify and check things -- pure perf optimization could help, deferred generation could help, to some extent architecture and maturity tracks could help but -- we need to bring all those efforts together and solve this, since it feels like it blocks the rapid experimentation that will actually break us out of beta

## Filed

- OR-8703 (P2, requirement): the packages formally separated for what it buys, tests co-located and cheapened at
  their level (with OR-8583, OR-8593; never a directory moved for its own sake).
- OR-8704 (P2, requirement): kyr-rules, an upstream package that imports only Kyr and judges consequences, a setting's
  ruleset verified over it in milliseconds.
- OR-8705 (P2, direction): a warm process for verification, the start paid once a process (a play server for the
  specs), with its reset and invalidation answered first.
- OR-8706 (P1, requirement): the fast gates honest and the inner loop one programme (OR-7494's, raised by this ask):
  what check:fast and test:small prove and cost, the tests tiered and cheapened, Kyr not the bottleneck; perf,
  deferred generation and the maturity track brought to it together.
