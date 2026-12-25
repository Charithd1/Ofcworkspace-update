# Monsoon Bean: the cafe website the agents built

A team of AI agents in OFCWorkspace built this site on 8 December 2026. It is a demo, not a real cafe. This README was added later; the agents wrote the rest of this folder.

![Home page](../screenshots/website/01-home.png)

## What it does

**Menu** with prices in rupees, search and filters.

![Menu](../screenshots/website/02-menu.png)

**Table booking** with live seat counts. A full slot cannot be picked.

![Table booked, with a booking code](../screenshots/website/03-table-booked.png)

**Owner page** to confirm or cancel bookings and edit the menu.

![Owner page](../screenshots/website/04-owner-portal.png)

**Phone screens** work too.

![Home, menu and booking at phone size](../screenshots/website/05-phone-size.png)

## Run it

Needs [Node.js](https://nodejs.org) 24. Nothing else to install.

```bash
npm test
npm start
```

Then open http://127.0.0.1:3100. The owner page uses a demo password unless you set `OWNER_PASSWORD` first. Do not put the site online as it is.

## Files

| File | What it is |
|---|---|
| [CONTRACT.md](CONTRACT.md) | The plan the head agent wrote |
| `server.js`, `db.js` | Server and database |
| `public/` | The web pages |
| `tests/` | The reviewer's 23 tests, all passing on 25 December |
| [REVIEW.md](REVIEW.md) | The reviewer's report, written before the booking bug was fixed |

Known faults are listed in [what failed](../02-failed.md).
