# What remains to reach the goal

In priority order:

| # | Work | Done when |
|---|---|---|
| 1 | Stop agents from waiting forever for an answer | The strict test runs to the end with nobody present |
| 2 | Use the website method for every job: plan, small parts, separate reviewer | The strict tasks are run this way and scored |
| 3 | Give each part to a model that can do it | The same tasks are compared on a free and a stronger model |
| 4 | Check that the content is right, not only that a file exists | The app's verdict agrees with the hidden checks |
| 5 | Make sure every agent picks up its task | A stuck agent is noticed and replaced without me |
| 6 | Join the two lines of code | The new screens and "continue after a restart" (11 December) are in one version, and all tests pass |
| 7 | **Repeat the strict test with new tasks. This is the real goal** | Most tasks pass three times out of three |

**Also needed**

- Back up the current code online. The version on my laptop is not linked to any GitHub repository.
- Try the Amazon Bedrock models for real. The connection is built but has only been tested with stand-in replies.
- Fix the two small website faults.

## Where I would like advice

1. Should I focus on one kind of job, such as small websites, and make it very reliable first?
2. Is "passes three times out of three on unseen tasks" a fair main measure?
3. Is it fair to use a stronger paid model for planning and free models for the rest?
