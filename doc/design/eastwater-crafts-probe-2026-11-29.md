# Eastwater: three crafts behind the market bell

*Exploratory sketch, 29 November 2026. Branch: `copilot/eastwater-crafts-probe`.*

This is not yet canon in the large. The first proving slice is now implemented away from the start: Aster's factor
scenario is placed at the eastern harbour, and its Eastwater grain module is handed on by the home's Company board.
The rest of this note remains direction.

## Built slice and open direction

**Settled in play**

- `factor` is a real profession using the broker portrait.
- Aster and the Guldríce agent follow that profession path.
- the Company's `rankIn` and `deedsFor` gate and record Eastwater work;
- a commoner can haul and weigh one physical grain sack for wages;
- a genteel company can audit the pre-bell weights and buy one sack for Company stock;
- the purchase closes at 09:00, and the warrant is a physical document transferred to the board;
- the factor's office is placed toward the east, not in the first town.

The proof is [eastwater-tradecraft.pin.test.ts](../../test/features/world/eastwater-tradecraft.pin.test.ts). Its authored
module is [data/situations/eastwater](../../data/situations/eastwater/), installed beside the factor in
[factors.scenario.json](../../data/scenarios/factors.scenario.json).

**Open**

- the other four resource families and the five-node tournament;
- conversions beyond grain stock, coin and the Company's warrant;
- a recurrent Eastwater contract rather than one lot;
- the Statecraft audit as an office with duties, succession and sanctions;
- the Stagecraft rehearsal loft, the Wharf Tragedians and their public procession;
- Aline, the Miller's Fellowship and other ways to carry grain, credentials or rumours onward.

The built slice tests one question: can a second institution beside an anchor's Company have a real exchange without
emptying the first town or inventing a parallel faction engine?

## The shape

The **Eastwater Office** is the grain factors' counting-room at a harbour town's landing. It buys lots before the public
market bell. The Company can use its board, contracts and scales. The Office can use the Company's reach, strong backs
and willingness to enter places a clerk cannot.

The Office has three practices, not three factions:

| Craft | What it handles | Public face | Secret risk |
| --- | --- | --- | --- |
| **Tradecraft** | measures, credit, warehouses, routes, scarcity, custody | factors, factors' boys, scales, split tallies | a market is moved for private advantage |
| **Statecraft** | licences, reports, offices, protection, informants, succession | inspectors, clerks, bonded stores, seals | public authority launders a private interest |
| **Stagecraft** | ceremonies, rumour, rehearsals, theology, disguises, public grief | tragedians, mourners, preachers, mystery rites | people are made to believe a shortage, death or miracle that serves an office |

Tradecraft is the Office's ordinary work. Statecraft is what keeps it lawful. Stagecraft is what lets it change what the
harbour thinks happened. Each craft can operate without the others, but the Office has become dependent on all three.

The family is broader than espionage:

- a **spy network** is Statecraft with disciplined cut-outs and compromised cells;
- a **tragedians' company** is Stagecraft with a public audience and a private patron;
- a **mystery cult** is Stagecraft joined to theology, initiation and forbidden knowledge;
- a **factors' office** is Tradecraft with licences and information;
- a chapter, court, guild or ministry has the same institutional bones, but a different material procedure.

No member has an alignment called “Tradecraft.” A person practises, serves, deserts, or subverts a concrete office.

## The Eastwater Office

### Places

- **The measuring floor:** public counter, brass scales, bell-rope, three sample sacks, a clerk's desk.
- **The tally room:** duplicate ledgers, cancelled tallies, route marks, the private seal.
- **The understore:** grain already paid for, one empty bay, a door to the landing.
- **The rehearsal loft:** a room over the counting-room, hired by the Wharf Tragedians for a new winter piece.

The first three are present-tense Tradecraft. The loft is not a hidden lair. People rehearse there in daylight. Its
secret is that some rehearsals are also briefings, and some prop funerals become real public ceremonies.

### Roles

- **The Senior Factor:** publicly answers for Eastwater's scales. Wants the Office solvent before the quarter ends.
- **The Tally Clerk:** keeps the true and the shown book. Wants the two books never read by the same person.
- **The Quay Inspector:** Statecraft's office-holder. Can impound a lot, but must name a lawful reason.
- **The Chorus Steward:** Stagecraft's working artist. Produces the Wharf Tragedians' winter play and the Office's
  occasional “spontaneous” processions, vigils and rumours.

The split is simple: the Senior Factor needs the true market; the Clerk needs a second, cleaner record; the Inspector
needs a public office that survives an audit; the Steward thinks the Office should not own a theatre it cannot trust.

## Material records

- **A brass factor's tally**: gear, not money. One notch for sacks bought, one for a promised route.
- **The shown book**: the account that proves the Office paid the bell price.
- **The black leaf**: a removable leaf that proves tomorrow's shortage was manufactured today.
- **A mourning mask**: Stagecraft equipment. The same mask appears in a playbill and in a night procession.

A player coming from the corn-store with the tally can get one hearing. The tally does not admit the company into a
secret. It gives the Senior Factor a witness who can name why grain left town before the bell.

## The first playable situation: The Bell Before Bell

At first light, three events happen within one watch.

1. The Office buys a caravan's grain before the public bell.
2. The Wharf Tragedians rehearse *The Empty Granary*, whose famine scene is scheduled for the landing at noon.
3. The Quay Inspector receives a complaint that the grain was paid under a forged route seal.

The missing sixth lot is in the understore. It has been bought honestly but consigned to an unnamed road. The black leaf
says why: the Office will announce a shortage, stage a procession through the market, and raise the price after the
Company's next expedition. Half the rise is meant for winter fuel; half pays the Inspector's creditors.

The player's first evidence is not a confession. It is a contradiction:

- the shown book says six lots went east;
- the emptied bay says no cart crossed the landing;
- the rehearsal text calls a bell at noon that has not rung;
- the grain sacks carry today's seal.

### Crux family

The crux is **choosing which craft will name the event first**.

- **Tradecraft:** prove custody and use the true weights before the Office can move the grain.
- **Statecraft:** give the Inspector a lawful reason to open the understore, knowing the audit may expose the Company.
- **Stagecraft:** join or alter the noon performance so the crowd sees the contradiction before the price changes.

These are not three dialogue checks with the same reward. Each puts a different material state at risk.

### A six-move play loop

1. Present the corn-store tally to the Senior Factor.
2. Compare one public sample sack with the shown book, or question the Clerk under the Tally Keeper's procedure.
3. Read the rehearsal script, or ask the Chorus Steward who paid for the masks.
4. Reach the understore by lawful seal, a factor's tally, the Clerk's key, or the performance's prop route.
5. At the bell, choose one public account:
   - open the stored grain and name the false shortage;
   - carry the black leaf to the Company and let it decide who gets the contract;
   - perform the mourning piece with the true account in it;
   - give the Inspector a sealed but partial report.
6. Leave with one durable receipt:
   - the Office owes the Company grain credit;
   - the Inspector owes the Company a lawful favour;
   - the Tragedians retain the true ending;
   - or the Office knows exactly who betrayed it.

### Aftermath

The result must change something another module can see.

- `eastwater_accounted` opens the grain contract at the Company's board.
- `eastwater_credit` grants a concrete credit, price or freight service.
- `eastwater_audit` places the Inspector or a deputy in the Office and changes what it may buy in secret.
- `eastwater_play_kept` makes the true shortage part of the troupe's performed repertoire.
- `eastwater_exposed` makes the Company unwelcome at the public counter but known to the private network.

No private “story solved” flag stands for all five. Each is a relation, claim, placement, custody, promise or report another
author can read.

## The anchor Company's reciprocal side

The second institution should not merely sell the adventuring Company things. The Company has something the Office
lacks: a public body that can vouch, carry, fail and return with witnesses.

The Office gives the Company:

- forward contracts and credit;
- lawful routes, warehouses and passage records;
- information about shortages, harvests and which roads are actually moving;
- a later route into factors' networks, state offices, theatres, shrines or cults.

The Company gives the Office:

- a witnessed delivery that cannot be denied in a ledger;
- an independent inspection by people not on its payroll;
- return of a missing clerk, tally, contract or witness;
- a public judgement the Office cannot make for itself without admitting faction.

That reciprocity is the test for a second institution beside the Company's board. It must be useful without owning the
Company, and dangerous without becoming the default quest dispenser.

## Tradecraft, Statecraft, Stagecraft as future families

These are practice families for authors and assembly, not player classes yet.

### Tradecraft institutions

Factors, assayers, insurers, carriers, exchangers, market companies, warehouse societies, printers and salvage brokers.
They manage custody, value, trust, scarcity, transport and credit.

A Tradecraft split is usually between the market's need, a private contract and the people who bear the shortage.

### Statecraft institutions

Inspectors, chanceries, spy networks, couriers, wardens, councils, diplomatic houses and succession offices. They manage
permission, jurisdiction, report, secrecy, legitimacy and continuity.

A Statecraft split is usually between an office's duty, its holder's survival and the patron who may replace either.

### Stagecraft institutions

Tragedians, theologians, choruses, ritual schools, mystery cults, heralds, reliquaries and image-makers. They manage
attention, witness, rehearsal, script, symbol, revelation and collective belief.

A Stagecraft split is usually between the act's public truth, its hidden instruction and what the audience does after
believing it.

A semi-secret organization can combine these in unequal parts:

- the Eastwater Office: **Tradecraft**, with Statecraft cover and Stagecraft influence;
- a spy network: **Statecraft**, using Tradecraft routes and Stagecraft identities;
- a mystery cult: **Stagecraft**, using Statecraft initiation and Tradecraft provision;
- a court theatre: **Stagecraft** in a Statecraft office that sells Tradecraft favours;
- the Miller's Fellowship: **Tradecraft** in its grain and labour, Statecraft in debt, Stagecraft in the myth of the good
  loaf and the bad harvest.

## The guardrail

A named network does not make a playable institution. The first proving case needs:

1. one actual place;
2. one routine people can observe;
3. one office-holder and one internal rival;
4. one material record or object that can move;
5. one external claimant or dependent;
6. one outcome that changes a route, price, service, custody, promise or public report;
7. one later situation that reads that change.

The next creative play is [three emanations in the City of Seven Towers](body-politics-three-emanations-2026-11-29.md):
a funerary cult, a troupe caught in royal parts, and a spy network whose chapters drift abroad. It tests how each body
presses on the others without turning the crafts into character classes or alignment labels.

Until those exist, the name is rumour. The corn-store tally is evidence a factor may recognize. It is not a passage to a
counting-house the world has not seated.

## First implementation if this survives the play

Make a single `data/situations/eastwater-office/` kernel situation with an imported landing, market, Company board and
factor. Give it three cause draws: a lawful but cruel shortage, an Inspector's forged seal, or a Stagecraft piece that
warns of a real shortage nobody wants to announce. Keep the place fixed and the crux varied.

Prove first:

- the tally gets a real hearing;
- the black leaf is physically movable and consequential;
- the noon performance changes the crowd only if witnessed;
- the Inspector's audit is lawful only with a stated cause;
- the result leaves one executable Company contract.

Only after that should the Office become an anchor identity, a region-wide route, or a cell in a larger network.
