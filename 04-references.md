# References

## Built on

| Project | Used for |
|---|---|
| [Munder Difflin](https://github.com/HarnessMD/munder-difflin) (MIT) | The base app: desktop shell, office view, running agents and messages between them |
| [Agency Agents](https://github.com/msitarzewski/agency-agents) (MIT) | The catalogue of specialist agent roles |
| [Electron](https://www.electronjs.org) | Desktop app framework |
| [Docker](https://www.docker.com) | Keeping agents in a sealed space |
| [OpenCode](https://opencode.ai) and [OpenRouter](https://openrouter.ai) | Running agents and reaching free models |

OFCWorkspace is not written from scratch. It extends Munder Difflin with planning, budgets, sealed runs, checking and the inbox, fleet and phone screens. Full list: [third-party licences](references/THIRD_PARTY_LICENSES.md) and [notices](references/NOTICE.md).

**AI coding agents** (mainly Claude, Codex and Antigravity) were used to write code, tests and reports under my direction.

## Evidence in this folder

| Folder | What it holds |
|---|---|
| [website](website) | The cafe site as the agents left it |
| [evidence/website-build](evidence/website-build) | Log, tasks given to each agent, their reports, today's test output |
| [evidence/strict-test](evidence/strict-test) | All five strict tests, and the runs that did not count |
| [evidence/app](evidence/app) | Report on the new screens and their tests |

In the logs, `god` is the name the software uses for the head agent. Some links in these working documents point to files on my PC and will not open here. My Windows user name in file paths has been replaced with `me`.

## Run the website yourself

Needs [Node.js](https://nodejs.org) 24. Nothing else to install.

```bash
cd website
npm test
npm start
```

Then open http://127.0.0.1:3100. The owner page uses a demo password unless you set `OWNER_PASSWORD` first. The site is a demo for one computer, so do not put it online as it is.

`REVIEW.md` in that folder was written before the booking bug was fixed, so it still lists the bug as open.
