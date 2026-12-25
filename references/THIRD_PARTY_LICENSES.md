# Third-party licences, assets and attribution

The notices that must ship with every copy are collected in `../NOTICE.md`
(packaged into the app's `resources/` folder with `LICENSE.txt` and
`fonts-LICENSE.txt`).

## 1. Source provenance

| Component | Origin | Licence | Where the notice lives |
| --- | --- | --- | --- |
| Application code (everything under `src/`, `test/`, `tools/` except as noted) | Munder Difflin @ `7f3281568ff1c2883afef92c034e31d5348c8cd1` (https://github.com/HarnessMD/munder-difflin), © 2026 Chaitanya Giri, then modified | MIT | `LICENSE`, `NOTICE.md` |
| Specialist catalog `catalog/agency-agents/` (282 definitions + `divisions.json`) | Agency Agents @ `f99f6aa910a442b0197b768ce0ea7751e35e2060`, © 2025 AgentLand Contributors, **unmodified** | MIT | `catalog/agency-agents/LICENSE`, per-file hashes in `PROVENANCE.json` |
| Catalog importer, catalog adapter, tile/icon generators, docs | new in Agent Workspace | MIT (project licence) | — |
| Office maps `src/renderer/src/assets/maps/*.tmj` | vendored by upstream from shahar061/the-office | ISC | `NOTICE.md` |
| Fonts (Press Start 2P, Inter, JetBrains Mono, latin subsets) | Google Fonts / rsms / JetBrains | SIL OFL 1.1 | `src/renderer/src/assets/fonts/LICENSE.txt` |
| Bundled skills `resources/skills/` | upstream Munder Difflin | MIT (upstream) | `LICENSE` |
| Electron runtime (packaged binary) | Electron 32.3.3 + Chromium | MIT + Chromium's licences | electron-builder copies `LICENSE.electron.txt` and `LICENSES.chromium.html` into packaged apps |

## 2. Assets: retained, removed, replaced

| Asset | Status | Reason |
| --- | --- | --- |
| LimeZu "Modern Interiors" tilesets (`interiors.png`, `office-tileset.png`, `a5-office-floors-walls.png`) + `LIMEZUASSETS-LICENSE.txt` | **Removed, replaced** by original placeholders from `tools/gen-office-tiles.py` (same size and gid layout) | Licence purchased by the upstream author; text: "YOU CAN'T RESELL OR DISTRIBUTE THE ASSET TO OTHERS". Not excluded from this project's git history because the history was started fresh without them. To restore the art, buy your own licence and credit LimeZu |
| Upstream logo / icons (`docs/logo*.png/svg`, `build/icon.{png,ico,icns,svg}`, favicons, banners, badges) | **Removed, replaced** by an original placeholder mark (`tools/gen-brand-icons.py` → `build/icon.*`, `resources/brand/logo.png`) | Upstream brand |
| Office maps (`*.tmj`) | Retained | ISC; layout data only |
| Fonts | Retained | OFL; notice kept |
| Procedural cast sprites (`portraitArt.ts`, `cast.ts`) | Retained | MIT code. **Open issue**: the cast and themes are named after TV series (*The Office*: Michael, Pam, Jim, Dwight…; `brooklyn99`, `friends`, `got`, `hogwarts` theme ids) and the original product name parodies *Dunder Mifflin*. These are trademark/character references, not licensed assets. Recommend renaming the cast and dropping TV-show themes before any public release |
| `docs/hires/` (hire spec, schema, gallery manifests, validator) | Retained | MIT; the parity test uses it. The gallery HTML and manifests still carry upstream branding/homepages; not shipped in the app |
| `.claude/skills/ian-xiaohei-illustrations` (blog illustration skill, separately licensed) | Removed | Marketing tooling, not app code |
| Blog, website, screenshots, media, PR evidence, landing videos | Removed | Upstream marketing content |

## 3. npm dependencies

Production dependency tree after the cleanup: **300 packages**.

| Licence | Count |
| --- | --- |
| MIT | 279 |
| ISC | 10 |
| BSD-3-Clause | 5 |
| Apache-2.0 | 3 |
| BSD-2-Clause | 1 |
| (MIT OR WTFPL) — `expand-template` | 1 |
| (BSD-2-Clause OR MIT OR Apache-2.0) — `rc` | 1 |

No copyleft (GPL/LGPL/AGPL/MPL) licences in the production tree. Each
package's own licence file travels inside `node_modules` (and the packaged
`app.asar`). Dev-only tooling (Electron, electron-builder, Vite, TypeScript,
@electron/rebuild, …) is not redistributed except the Electron runtime itself.

Removed from the tree: `posthog-node` (MIT), `electron-updater` (MIT),
`tunnelmole` (MIT), `localtunnel` (MIT), `@types/localtunnel` (MIT).

Regenerate this table from `package-lock.json` with the snippet in
`LOCAL_DEVELOPMENT.md` §License inventory.

<details><summary>Full production list (name | version | licence)</summary>

| Package | Version | Licence |
| --- | --- | --- |
| @babel/runtime | 7.29.7 | MIT |
| @codemirror/autocomplete | 6.20.2 | MIT |
| @codemirror/commands | 6.10.3 | MIT |
| @codemirror/lang-css | 6.3.1 | MIT |
| @codemirror/lang-html | 6.4.11 | MIT |
| @codemirror/lang-javascript | 6.2.5 | MIT |
| @codemirror/lang-json | 6.0.2 | MIT |
| @codemirror/lang-markdown | 6.5.0 | MIT |
| @codemirror/lang-python | 6.2.1 | MIT |
| @codemirror/lang-yaml | 6.1.3 | MIT |
| @codemirror/language | 6.12.3 | MIT |
| @codemirror/lint | 6.9.6 | MIT |
| @codemirror/search | 6.7.0 | MIT |
| @codemirror/state | 6.6.0 | MIT |
| @codemirror/theme-one-dark | 6.1.3 | MIT |
| @codemirror/view | 6.43.0 | MIT |
| @floating-ui/core | 1.7.5 | MIT |
| @floating-ui/dom | 1.7.6 | MIT |
| @floating-ui/utils | 0.2.11 | MIT |
| @hono/node-server | 1.19.17 | MIT | optional
| @lezer/common | 1.5.2 | MIT |
| @lezer/css | 1.3.3 | MIT |
| @lezer/highlight | 1.2.3 | MIT |
| @lezer/html | 1.3.13 | MIT |
| @lezer/javascript | 1.5.4 | MIT |
| @lezer/json | 1.0.3 | MIT |
| @lezer/lr | 1.4.10 | MIT |
| @lezer/markdown | 1.6.4 | MIT |
| @lezer/python | 1.1.19 | MIT |
| @lezer/yaml | 1.0.4 | MIT |
| @marijn/find-cluster-break | 1.0.2 | MIT |
| @modelcontextprotocol/sdk | 1.29.0 | MIT | optional
| @monaco-editor/loader | 1.7.0 | MIT |
| @monaco-editor/react | 4.7.0 | MIT |
| @openai/agents-core | 0.11.8 | MIT |
| @openai/agents-realtime | 0.11.8 | MIT |
| @pixi/colord | 2.9.6 | MIT |
| @types/debug | 4.1.13 | MIT |
| @types/earcut | 3.0.0 | MIT |
| @types/estree | 1.0.8 | MIT |
| @types/estree-jsx | 1.0.5 | MIT |
| @types/hast | 3.0.5 | MIT |
| @types/mdast | 4.0.4 | MIT |
| @types/ms | 2.1.0 | MIT |
| @types/node | 22.19.19 | MIT |
| @types/prop-types | 15.7.15 | MIT |
| @types/react | 18.3.29 | MIT |
| @types/unist | 2.0.11 | MIT |
| @types/unist | 3.0.3 | MIT |
| @types/ws | 8.18.1 | MIT |
| @uiw/codemirror-extensions-basic-setup | 4.25.10 | MIT |
| @uiw/react-codemirror | 4.25.10 | MIT |
| @ungap/structured-clone | 1.3.3 | ISC |
| @webgpu/types | 0.1.70 | BSD-3-Clause |
| @xmldom/xmldom | 0.8.15 | MIT |
| @xterm/addon-fit | 0.10.0 | MIT |
| @xterm/addon-unicode11 | 0.9.0 | MIT |
| @xterm/addon-webgl | 0.19.0 | MIT |
| @xterm/xterm | 5.5.0 | MIT |
| accepts | 2.0.0 | MIT | optional
| ajv | 8.20.0 | MIT | optional
| ajv-formats | 3.0.1 | MIT | optional
| bail | 2.0.2 | MIT |
| base64-js | 1.5.1 | MIT |
| better-sqlite3 | 11.10.0 | MIT |
| bindings | 1.5.0 | MIT |
| bl | 4.1.0 | MIT |
| body-parser | 2.3.0 | MIT | optional
| buffer | 5.7.1 | MIT |
| bytes | 3.1.2 | MIT | optional
| call-bound | 1.0.4 | MIT | optional
| ccount | 2.0.1 | MIT |
| character-entities | 2.0.2 | MIT |
| character-entities-html4 | 2.1.0 | MIT |
| character-entities-legacy | 3.0.0 | MIT |
| character-reference-invalid | 2.0.1 | MIT |
| chownr | 1.1.4 | ISC |
| classnames | 2.5.1 | MIT |
| codemirror | 6.0.2 | MIT |
| comma-separated-tokens | 2.0.3 | MIT |
| commit-graph | 2.4.0 | MIT |
| content-disposition | 1.1.0 | MIT | optional
| content-type | 1.0.5 | MIT | optional
| content-type | 2.0.0 | MIT | optional
| content-type | 2.0.0 | MIT | optional
| cookie | 0.7.2 | MIT | optional
| cookie-signature | 1.2.2 | MIT | optional
| cors | 2.8.6 | MIT | optional
| crelt | 1.0.6 | MIT |
| csstype | 3.2.3 | MIT |
| debug | 4.4.3 | MIT |
| decode-named-character-reference | 1.3.0 | MIT |
| decompress-response | 6.0.0 | MIT |
| deep-extend | 0.6.0 | MIT |
| depd | 2.0.0 | MIT | optional
| dequal | 2.0.3 | MIT |
| detect-libc | 2.1.2 | Apache-2.0 |
| devlop | 1.1.0 | MIT |
| earcut | 3.0.2 | ISC |
| ee-first | 1.1.1 | MIT | optional
| encodeurl | 2.0.0 | MIT | optional
| end-of-stream | 1.4.5 | MIT |
| escape-html | 1.0.3 | MIT | optional
| escape-string-regexp | 5.0.0 | MIT |
| estree-util-is-identifier-name | 3.0.0 | MIT |
| etag | 1.8.1 | MIT | optional
| eventemitter3 | 5.0.4 | MIT |
| eventsource | 3.0.7 | MIT | optional
| eventsource-parser | 3.1.0 | MIT | optional
| expand-template | 2.0.3 | (MIT OR WTFPL) |
| express | 5.2.1 | MIT | optional
| express-rate-limit | 8.5.2 | MIT | optional
| extend | 3.0.2 | MIT |
| fast-uri | 3.1.7 | BSD-3-Clause | optional
| file-uri-to-path | 1.0.0 | MIT |
| finalhandler | 2.1.1 | MIT | optional
| forwarded | 0.2.0 | MIT | optional
| fresh | 2.0.0 | MIT | optional
| fs-constants | 1.0.0 | MIT |
| gifuct-js | 2.1.2 | MIT |
| github-from-package | 0.0.0 | MIT |
| hast-util-to-jsx-runtime | 2.3.6 | MIT |
| hast-util-whitespace | 3.0.0 | MIT |
| hono | 4.13.3 | MIT | optional
| html-parse-stringify | 4.0.1 | MIT |
| html-url-attributes | 3.0.1 | MIT |
| http-errors | 2.0.1 | MIT | optional
| i18next | 26.3.6 | MIT |
| iconv-lite | 0.7.2 | MIT | optional
| iconv-lite | 0.7.2 | MIT | optional
| ieee754 | 1.2.1 | BSD-3-Clause |
| inherits | 2.0.4 | ISC |
| ini | 1.3.8 | ISC |
| inline-style-parser | 0.2.7 | MIT |
| ipaddr.js | 1.9.1 | MIT | optional
| is-alphabetical | 2.0.1 | MIT |
| is-alphanumerical | 2.0.1 | MIT |
| is-decimal | 2.0.1 | MIT |
| is-hexadecimal | 2.0.1 | MIT |
| is-plain-obj | 4.1.0 | MIT |
| is-promise | 4.0.0 | MIT | optional
| ismobilejs | 1.1.1 | MIT |
| jose | 6.2.3 | MIT | optional
| js-binary-schema-parser | 2.0.3 | MIT |
| js-tokens | 4.0.0 | MIT |
| json-schema-traverse | 1.0.0 | MIT | optional
| json-schema-typed | 8.0.2 | BSD-2-Clause | optional
| longest-streak | 3.1.0 | MIT |
| loose-envify | 1.4.0 | MIT |
| markdown-table | 3.0.4 | MIT |
| mdast-util-find-and-replace | 3.0.2 | MIT |
| mdast-util-from-markdown | 2.0.3 | MIT |
| mdast-util-gfm | 3.1.0 | MIT |
| mdast-util-gfm-autolink-literal | 2.0.1 | MIT |
| mdast-util-gfm-footnote | 2.1.0 | MIT |
| mdast-util-gfm-strikethrough | 2.0.0 | MIT |
| mdast-util-gfm-table | 2.0.0 | MIT |
| mdast-util-gfm-task-list-item | 2.0.0 | MIT |
| mdast-util-mdx-expression | 2.0.1 | MIT |
| mdast-util-mdx-jsx | 3.2.0 | MIT |
| mdast-util-mdxjs-esm | 2.0.1 | MIT |
| mdast-util-phrasing | 4.1.0 | MIT |
| mdast-util-to-hast | 13.2.1 | MIT |
| mdast-util-to-markdown | 2.1.2 | MIT |
| mdast-util-to-string | 4.0.0 | MIT |
| media-typer | 1.1.0 | MIT | optional
| media-typer | 1.1.0 | MIT | optional
| merge-descriptors | 2.0.0 | MIT | optional
| micromark | 4.0.2 | MIT |
| micromark-core-commonmark | 2.0.3 | MIT |
| micromark-extension-gfm | 3.0.0 | MIT |
| micromark-extension-gfm-autolink-literal | 2.1.0 | MIT |
| micromark-extension-gfm-footnote | 2.1.0 | MIT |
| micromark-extension-gfm-strikethrough | 2.1.0 | MIT |
| micromark-extension-gfm-table | 2.1.1 | MIT |
| micromark-extension-gfm-tagfilter | 2.0.0 | MIT |
| micromark-extension-gfm-task-list-item | 2.1.0 | MIT |
| micromark-factory-destination | 2.0.1 | MIT |
| micromark-factory-label | 2.0.1 | MIT |
| micromark-factory-space | 2.0.1 | MIT |
| micromark-factory-title | 2.0.1 | MIT |
| micromark-factory-whitespace | 2.0.1 | MIT |
| micromark-util-character | 2.1.1 | MIT |
| micromark-util-chunked | 2.0.1 | MIT |
| micromark-util-classify-character | 2.0.1 | MIT |
| micromark-util-combine-extensions | 2.0.1 | MIT |
| micromark-util-decode-numeric-character-reference | 2.0.2 | MIT |
| micromark-util-decode-string | 2.0.1 | MIT |
| micromark-util-encode | 2.0.1 | MIT |
| micromark-util-html-tag-name | 2.0.1 | MIT |
| micromark-util-normalize-identifier | 2.0.1 | MIT |
| micromark-util-resolve-all | 2.0.1 | MIT |
| micromark-util-sanitize-uri | 2.0.1 | MIT |
| micromark-util-subtokenize | 2.1.0 | MIT |
| micromark-util-symbol | 2.0.1 | MIT |
| micromark-util-types | 2.0.2 | MIT |
| mime-db | 1.54.0 | MIT | optional
| mime-db | 1.54.0 | MIT | optional
| mime-db | 1.54.0 | MIT | optional
| mime-db | 1.54.0 | MIT | optional
| mime-types | 3.0.2 | MIT | optional
| mime-types | 3.0.2 | MIT | optional
| mime-types | 3.0.2 | MIT | optional
| mime-types | 3.0.2 | MIT | optional
| mimic-response | 3.1.0 | MIT |
| minimist | 1.2.8 | MIT |
| mkdirp-classic | 0.5.3 | MIT |
| monaco-editor | 0.52.2 | MIT |
| ms | 2.1.3 | MIT |
| napi-build-utils | 2.0.0 | MIT |
| negotiator | 1.0.0 | MIT | optional
| node-abi | 3.92.0 | MIT |
| node-addon-api | 7.1.1 | MIT |
| node-pty | 1.1.0 | MIT |
| object-assign | 4.1.1 | MIT |
| object-inspect | 1.13.4 | MIT | optional
| on-finished | 2.4.1 | MIT | optional
| once | 1.4.0 | ISC |
| openai | 6.44.0 | Apache-2.0 |
| parse-entities | 4.0.2 | MIT |
| parse-svg-path | 0.1.2 | MIT |
| parseurl | 1.3.3 | MIT | optional
| path-to-regexp | 8.4.2 | MIT | optional
| pixi.js | 8.18.1 | MIT |
| pkce-challenge | 5.0.1 | MIT | optional
| prebuild-install | 7.1.3 | MIT |
| prop-types | 15.8.1 | MIT |
| property-information | 7.2.0 | MIT |
| proxy-addr | 2.0.7 | MIT | optional
| pump | 3.0.4 | MIT |
| qs | 6.16.0 | BSD-3-Clause | optional
| range-parser | 1.2.1 | MIT | optional
| raw-body | 3.0.2 | MIT | optional
| rc | 1.2.8 | (BSD-2-Clause OR MIT OR Apache-2.0) |
| react | 18.3.1 | MIT |
| react-dom | 18.3.1 | MIT |
| react-i18next | 17.0.11 | MIT |
| react-icons | 5.6.0 | MIT |
| react-infinite-scroller | 1.2.6 | MIT |
| react-is | 16.13.1 | MIT |
| react-markdown | 10.1.0 | MIT |
| react-tooltip | 5.30.1 | MIT |
| reactjs-popup | 2.0.6 | MIT |
| readable-stream | 3.6.2 | MIT |
| remark-gfm | 4.0.1 | MIT |
| remark-parse | 11.0.0 | MIT |
| remark-rehype | 11.1.2 | MIT |
| remark-stringify | 11.0.0 | MIT |
| require-from-string | 2.0.2 | MIT | optional
| router | 2.2.0 | MIT | optional
| safe-buffer | 5.2.1 | MIT |
| scheduler | 0.23.2 | MIT |
| semver | 7.8.1 | ISC |
| send | 1.2.1 | MIT | optional
| serve-static | 2.2.1 | MIT | optional
| setprototypeof | 1.2.0 | ISC | optional
| side-channel | 1.1.1 | MIT | optional
| side-channel-list | 1.0.1 | MIT | optional
| side-channel-map | 1.0.1 | MIT | optional
| side-channel-weakmap | 1.0.2 | MIT | optional
| simple-concat | 1.0.1 | MIT |
| simple-get | 4.0.1 | MIT |
| space-separated-tokens | 2.0.2 | MIT |
| state-local | 1.0.7 | MIT |
| statuses | 2.0.2 | MIT | optional
| string_decoder | 1.3.0 | MIT |
| stringify-entities | 4.0.4 | MIT |
| strip-json-comments | 2.0.1 | MIT |
| style-mod | 4.1.3 | MIT |
| style-to-js | 1.1.21 | MIT |
| style-to-object | 1.0.14 | MIT |
| tar-fs | 2.1.4 | MIT |
| tar-stream | 2.2.0 | MIT |
| tiny-lru | 11.4.7 | BSD-3-Clause |
| toidentifier | 1.0.1 | MIT | optional
| trim-lines | 3.0.1 | MIT |
| trough | 2.2.0 | MIT |
| tunnel-agent | 0.6.0 | Apache-2.0 |
| type-is | 2.1.0 | MIT | optional
| type-is | 2.1.0 | MIT | optional
| undici-types | 6.21.0 | MIT |
| unified | 11.0.5 | MIT |
| unist-util-is | 6.0.1 | MIT |
| unist-util-position | 5.0.0 | MIT |
| unist-util-stringify-position | 4.0.0 | MIT |
| unist-util-visit | 5.1.0 | MIT |
| unist-util-visit-parents | 6.0.2 | MIT |
| unpipe | 1.0.0 | MIT | optional
| use-sync-external-store | 1.6.0 | MIT |
| util-deprecate | 1.0.2 | MIT |
| vary | 1.1.2 | MIT | optional
| vfile | 6.0.3 | MIT |
| vfile-message | 4.0.3 | MIT |
| w3c-keyname | 2.2.8 | MIT |
| wrappy | 1.0.2 | ISC |
| ws | 8.21.0 | MIT |
| zod | 4.4.3 | MIT |
| zod-to-json-schema | 3.25.2 | ISC | optional
| zustand | 4.5.7 | MIT |
| zwitch | 2.0.4 | MIT |

</details>

## 3a. Development-practice and design sources (Prompt 5) — no code vendored

| Source | Licence | What was used | Where |
| --- | --- | --- | --- |
| ECC — `affaan-m/ECC` v2.2.3, commit `4eb71d92a39cab44ad40ac9d8a6a5ccb4029d6c2` | MIT, © 2026 Affaan Mustafa | The *ideas* of four skills (`verification-loop`, `tdd-workflow`, `security-review`, `mcp-dependency-review`), rewritten as original text for this repository. No ECC file, script, hook, skill or package is in the source tree, the build or the app. | `docs/DEV_WORKFLOWS.md` |
| Creation OS — `product/creation-os`, `phase-2-surface-intelligence` @ `f840e1b` (the owner's own repository; it declares no licence) | none declared — treated as the owner's code | The *ideas* of `work_units.decide_verdict`, `execution/verification.verify`, `continuity/domain/reality`, `intelligence/work/provenance.digest`, `plan_ir.ir_digest`, `creation_goal.check_source`, re-implemented as new TypeScript. No source file was copied; the path and commit are recorded for provenance. | `src/shared/taskContract.ts`, `src/shared/verification.ts`, `src/main/provenance.ts` (header comments) |

If wording or code is later copied from either source, keep its notice with the copied material.

## 4. Attribution requirements checklist

- Keep `LICENSE` (Munder Difflin MIT notice) and `NOTICE.md` in source and
  packaged builds (`electron-builder.yml` `extraResources` copies both; the
  `files` list cannot, because its `!**/*.md` rule drops Markdown — which also
  means upstream's bundled `CHANGELOG.md` never actually shipped).
- Keep `catalog/agency-agents/LICENSE` with the catalog (it is shipped via
  `extraResources`).
- Keep `src/renderer/src/assets/fonts/LICENSE.txt` (OFL). Upstream did not
  package it; it now ships as `resources/fonts-LICENSE.txt`.
- If LimeZu art is ever restored: credit with a link to https://limezu.itch.io/
  in the app's about/credits surface and README, under your own licence.
