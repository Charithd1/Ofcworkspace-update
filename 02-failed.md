# What failed, and why

## 1. It passed 0 of 10 unseen tasks

This is the most important result. A separate AI agent wrote 12 tasks without seeing my code, and the answers were scored by hidden checks. Ten tasks ran, three times each. **None passed.** The other two were blocked before they started by the app's own password and key protection.

| Task | Best result with files delivered |
|---|---|
| Decide which desktop requests a policy allows | 17 of 24 checks |
| Build the checkout for a small online shop | 17 of 39 |
| Continue a job list after a crash | 10 of 23 |
| Fix a bug and add a feature in an existing code library | 12 of 29 |
| Repair a documentation build | 5 of 15 |
| Board analysis where the request contains a false claim | 6 of 20 |
| Monthly budget summary from receipts | 6 of 22 |
| Quarterly sales figures | 5 of 24 |
| Settle facts from five conflicting sources | nothing delivered |
| Write a decoder for an unknown file format | nothing delivered |

Source: [last strict test, 2 December](evidence/strict-test/BASELINE-5.md). A task passes only if every check passes.

**Why it failed:**

- **Agents stopped to ask a question.** In 6 of the 10 runs in the last round, the agent asked me something and waited. Nobody was there to answer.
- **The free model was not strong enough.** All of these runs used one free model.
- **Results changed from run to run.** The desktop requests task scored 17 of 24 once, then delivered nothing twice.

**Why did the website work, then?** My best explanation is that it had a stronger head agent, a clear written plan, small separate jobs and a reviewer. The strict test mostly gave one free model the whole task. I have not tested this explanation yet.

## 2. The fix for question 1 has not been measured

The app can now tell an agent "the owner is away, state your assumptions and finish". I tried to measure it the same day, but most runs were not usable:

- [36 runs](evidence/strict-test/INVALID-RUNS-0353-0388.md) used the wrong settings because of a mistake in the test script.
- [Later runs](evidence/strict-test/INVALID-RUNS-0400-0427.md) hit the daily limit for free models.

So I cannot say whether it helps.

## 3. Agents do not always start

On the fashion store, one agent never picked up its task and did no work. The head agent had to stop it and get the job done another way ([notes](evidence/website-build/head-agent-notes.md)).

## 4. The website still has small faults

- **Missing address.** If you open the booking page directly, the footer shows dashes instead of the address and phone number. They load only from the Home page. The 23 tests and the reviewer both missed this. It was found today.
- **No booking lookup.** The page says the code is for tracking a reservation, but there is nowhere to enter it.

![Footer showing dashes instead of the address](screenshots/failed/01-footer-address-missing.png)

## 5. The app's own tests are not all clean

On 2 December: 3,346 passed, none failed and 74 were skipped. On 3 December, with the new screens added: **3,343 passed, 22 failed, 96 skipped** ([report](evidence/app/supervision-report.md)). One failure came from the new work and was fixed. The report puts the rest down to missing parts on that machine and older problems. I found no later full run.

## 6. An earlier claim was too strong

A report from 20 November called the app "fully qualified". That was [withdrawn the same day](evidence/app/correction-2026-11-20.md), and the strict tests above show why. I now go by the strict tests.
