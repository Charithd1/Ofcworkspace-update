# OFCWorkspace: project update

Dasari Lakshmi Charith. Status as of 25 December 2026.

## Where it stands

**A team of AI agents in OFCWorkspace built a working cafe website in about 30 minutes, using free models for the coding. But it failed every task in a strict test of unseen work, so it is not yet reliable on its own.** That reliability is the main goal, so the project is not done.

| Question | Answer | Proof |
|---|---|---|
| Can the agents build something real? | Yes. A cafe website with bookings and an owner page. | [Screenshots and timings](01-working.md) |
| Does that website still work? | Yes. Tested again today: 23 of 23 tests pass. | [Test output](evidence/website-build/test-output-2026-12-25.txt) |
| Do the agents check each other? | Yes. The reviewer found a real booking bug and another agent fixed it. | [Review](website/REVIEW.md) |
| Can I see and control what they do? | Yes, on the desktop. There is also a phone page. | [App screens](01-working.md#2-the-app-shows-what-the-agents-are-doing) |
| Can it finish unseen tasks alone? | **No. 0 of 10 passed** in the last strict test (2 December). | [What failed](02-failed.md) |

## What OFCWorkspace is

A desktop app that runs a small team of AI agents on my own computer. I describe a job. A head agent plans it, gives parts to other agents, and has the result checked.

```mermaid
flowchart LR
  A[Job in plain English] --> B[Head agent writes the plan] --> C[Agents build their parts] --> D[A different agent reviews and tests] --> F[Finished work]
  D -- bug found --> E[Another agent fixes it] --> F
```

The weak point today is **finishing unseen work correctly without help**.

## Read in this order (about 5 minutes)

1. [What works](01-working.md)
2. [What failed, and why](02-failed.md)
3. [What remains](03-remaining.md)
4. [References](04-references.md)

The [website the agents built](website) is included, so you can run it.

## About the proof

- The website screenshots and test results are from today, 25 December. The guests in them are made up.
- The app screenshots are from 3 December and show **demo data**, not a real job.
- The strict test results are from 2 December. The app has changed since, and the test has not been repeated.
