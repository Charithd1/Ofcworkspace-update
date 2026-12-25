# What works

## 1. The agents built a website in about 30 minutes

The job: a website for a cafe called Monsoon Bean, with a menu, opening hours, table booking and an owner page. Built on 8 December 2026.

| Time (IST) | What happened |
|---|---|
| 10:34 | Head agent writes the plan and starts two agents |
| 10:39 | Agent 1 finishes the server and database |
| 10:44 | Agent 2 finishes the web pages |
| 10:45 to 10:51 | Agent 3 reviews everything, writes 23 tests and **finds a booking bug** |
| 10:52 to 10:55 | Agent 4 fixes the bug |
| 11:05 | Last recorded activity on the site |

That is **21 minutes to build, review and fix**, and 31 minutes to the last activity. The times come from the [app's own log](evidence/website-build/run-log.jsonl) and the file dates. The log does not show when I typed the request.

The head agent ran on my Antigravity subscription. The other agents used free models, and the reviewer used a different model from the ones that wrote the code.

| Home | Menu |
|---|---|
| ![Home page](screenshots/website/01-home.png) | ![Menu with prices in rupees](screenshots/website/02-menu.png) |

**Booking works.** The 7:00 PM slot is full, so it cannot be picked. A booking for 8:00 PM gets a code.

![Table booked, with a booking code](screenshots/website/03-table-booked.png)

**The owner can confirm or cancel bookings and edit the menu.**

![Owner page with bookings](screenshots/website/04-owner-portal.png)

**It fits a phone screen too.**

![Home, menu and booking at phone size](screenshots/website/05-phone-size.png)

### The bug the reviewer caught

If the owner cancelled a booking and later confirmed it again, a time slot could hold 28 people when the limit is 20. The reviewer reported it with the steps to repeat it. After the fix, the site refuses. The test for this passes today.

### Checked again today

- [23 of 23 tests pass](evidence/website-build/test-output-2026-12-25.txt).
- Booking and the owner page were also tried in a real browser.
- These checks ran on a separate Linux machine, not the laptop it was built on.

A second, larger site (a fashion store) was built on 7 December. It took about two and a half hours, including later additions. Its [22 tests also pass today](evidence/website-build/second-site-test-output-2026-12-25.txt).

## 2. The app shows what the agents are doing

These screens use demo data.

**Office:** each agent appears at a desk with its current state.

![Office view](screenshots/app/01-office.png)

**Fleet board:** agents that need me come first, then the ones that failed. It also shows which model each agent is really using.

![Fleet board](screenshots/app/02-fleet-board.png)

**Inbox:** every question and problem in one place, with what happens if I ignore it.

![Inbox](screenshots/app/03-inbox.png)

**Phone page:** the same inbox on a phone on the same Wi-Fi. It is off by default.

<img src="screenshots/app/04-phone-companion.png" alt="Phone page" width="320">

## 3. It respects limits

- In the first strict test, the app stopped jobs when they reached their token limit. Nothing was spent on paid models.
- The app now says "unverified" when it cannot prove a result. An earlier version marked 7 of 9 failed results as "verified", and that was corrected ([record](evidence/strict-test/BASELINE-4.md)).
