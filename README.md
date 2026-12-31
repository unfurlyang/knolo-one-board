# One Board

[Try the replay](https://unfurlyang.cheekyturtle512.chatgpt.site/one-board/)  ·  [中文界面](https://unfurlyang.cheekyturtle512.chatgpt.site/one-board/?lang=zh)  ·  [Results](pack/report.json)  ·  [Receipt outputs](pack/verify-cite.json)

**Could these three darts score 117?** The three tip positions are the same in the first three recordings. The answer changes twice.

| What the camera recorded | Legal sums | Can we certify 117? |
| --- | --- | --- |
| [One uninterrupted take](evidence/tripod.md) | 77, 129 | No. It is impossible. |
| [A cut after dart 1](evidence/splice.md) | 77, 89, 117, 129 | It is possible, but still uncertain. |
| [The cut and both preset tags](evidence/witness.md) | 117 | Yes. Every legal reading agrees. |

![One Board replay. Two admissible readings, AAA and BBB, give 77 and 129. The mixed reading ABB gives 117 but is ruled out for this take.](docs/replay.png)

## The trap for an agent

A scores the throws as 7, 20, 50. B gives 19, 60, 50. Each individual number in **7 + 60 + 50** has a witness. There is no single witness for all three on the first recording. An agent that checks each item separately can cite intact evidence for an impossible answer.

Keep the take ID in the join. Choose a calibration once per take, reuse it wherever that take appears, then add the scores. [The solver](lib/score.mjs) also calculates which totals would slip in if the link were dropped. Switch to *After a cut* to see the same mixed reading become legal. The small lens shows the active dart at six times scale.

## Reproduce the result

Use Node.js 20 or later and npm. The first command installs the locked packages. All remaining commands work offline, with no API key or hosted service.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run check
npm run replay
npm run lab
```

- **check** rebuilds the exact image, replays the eight stored bundles with the published CLI, compares verify and cite output, and reads the returned objects through the stdio MCP server. It recomputes all six conclusions from those objects.
- **replay** starts with an empty directory. It performs eight new searches, exports, verifies and cites the resulting receipts, and compares the report with the checked-in one. The image, hit IDs and conclusions must repeat. New timestamps, receipt IDs and bundle hashes may differ.
- **lab** writes `dist/one-board.html`. Open it directly in a browser. The score is recomputed locally. The page illustrates the evidence. Run **check** for receipt verification.
- To keep a second complete audit, run `npm run rebuild -- second-run`. Choose an output directory that does not yet exist.

## Inspect one bundle

The [scorebook](evidence/scorebook.md), [camera register](evidence/register.md) and [tripod record](evidence/tripod.md) are separate hits. Follow any row's three evidence keys in [the report](pack/report.json). Each points to the original source, query, object ID and exported bundle. Here is the tripod check.

```sh
node node_modules/@knolo/cli/bin/knolo.mjs receipt verify pack/receipts/tripod.json --pack pack/board.v5
node node_modules/@knolo/cli/bin/knolo.mjs receipt cite pack/receipts/tripod.json --pack pack/board.v5
```

| [Image pin](pack/pin.json) | Value |
| --- | --- |
| sha256 | `0b982af52051c1ef93fb8dd008f83dc974df2a28b4af0b2a2b469cd6d54b239b` |
| stateRoot | `sha256-bc68ffdee2ee31c15b67fe514515cbd1406f2824fa80c019c759dfc3873fd849` |

The package reference `unfurlyang/one-board@1.0.0` labels this local example. The V5 image is in this repository. No registry is required. A receipt checks retrieval integrity. The scoring rule and the inputs still require review.

## Edge cases worth trying

- [Same sum](evidence/balance.md) gives 81 under both presets, even though the individual values change.
- [Missing log](evidence/fog.md) returns INCOMPLETE. A missing domain does not establish a score.
- [Cut back](evidence/return.md) rejoins the first and third shots by take ID. Grouping only adjacent frames would lose the link.

The [tests](test/score.test.mjs) compare every pixel under both presets against an independent polar scorer, then check 10,317 claims with a separate enumerator. The [ledger tests](test/ledger.test.mjs) try all 56 wrong placements of eight otherwise valid bundles. See [design notes](docs/design.md) for the evidence boundary and the limits of the model.

## Provenance

Created for [Knolo Open-Source Challenge #294, Lane 3](https://github.com/HiveForensics-AI/knolo-core/issues/294). The entrant is **unfurlyang**. OpenAI Codex produced and tested this work with the entrant's authorization. All logs, board rules and diagrams are original, synthetic teaching examples. [Apache-2.0](LICENSE).
