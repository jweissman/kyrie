# The bootstrap's weight, and the disk (the owner, 28 December)

The owner, on what the scripts make at every install: "What is all this bootstrap behavior doing? It seems heavy and like something that might slow down inner loop. Could things not build them on-demand iff they need them?" And, the same day: "Please try to do some housekeeping and make sure we are being thoughtful about disk utilization"; "We should aim for less than 50gb utilized on ubuntu if we can".

The lead's reading: the sixteen seconds were ten processes, most of them writing reports that no code reads. The install makes what the code loads and no more; a report is made when it is asked for. The larger cost beside it was the parse cache copied whole into each new worktree, 2.8 GB and a minute and a half. The disk held 189 worktrees. Became DR-371.
