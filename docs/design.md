# Audit design

## Two different checks

1. A model asks a question. [The client](../lib/stdio.mjs) starts the published MCP server on local stdio. Each search requests one hit from one mount. [The ledger](../lib/ledger.mjs) pairs the result with the receipt returned on the same call and uses the CLI to export, verify and cite it.
2. For each receipt, the ledger checks the expected question, image pin, principal, decision and result count. It calls `knolo_get` with the verified object ID and root, then matches the full returned object against that source including its line range. The single JSON block inside the returned object supplies the inputs to the scorer.
3. The scorer computes possible totals from integer positions and the shared take labels. A mismatch with the saved report fails the run. The viewer has no authority to certify a claim. The fictional camera log is an assumption even when its receipt is valid.

An image change requires an independently reviewed new pin. Compare with the pin published outside this repository if the repository itself is in doubt. An image, its tests and its expected output in one checkout are useful for reproduction. They cannot independently attest to the event.

## Inputs and boundaries

The board is an invented 384 × 384 raster, with pixel centres from 0 through 383. The game uses exact integer samples. [The scoring record](../evidence/scorebook.md) defines finite, integer ray directions and inclusive coloured rings. A cross product assigns each boundary to the sector on its clockwise side. This calculation has no measurement tolerance. The independent test uses angles and Euclidean distance on the entire finite grid. Agreement here says nothing about arbitrary continuous coordinates.

The take label is the join key. The [register](../evidence/register.md) names two camera presets. For three throws there are five partitions into takes and 57 ways to give the resulting takes nonempty domains out of A and B. Each test considers every possible target from 0 to 180. The production solver enumerates one assignment per take. The test independently tries every triple and discards the ones that break a constraint.

There are four verdicts. For at least one legal assignment, SUPPORTED means all totals equal the claim, EXCLUDED means none do, and UNRESOLVED means some do. An explicit lost record yields INCOMPLETE without enumeration. A malformed record is a separate input error. Counts describe possible assignments and have no probability weighting.

## How to reuse the idea

For a different small task, pass group IDs, their allowed choices and an item evaluator to `linkedAlternatives` in [score.mjs](../lib/score.mjs). For example, two measurements taken with one scale must use one calibration, even if another scale was used in between. Supply the actual domains. Do not presume independence when the same instrument recurs. Enumeration grows as the product of domain sizes. The included problem has at most eight rows.

## Local build

[The builder](../lib/pack.mjs) copies only eight named Markdown files with normalized LF endings to a fresh directory. It passes explicit empty roots for skills, memory and transcripts. The saved report omits absolute paths and transient process metadata. The proof material contains only synthetic queries with a fixed exercise session label.

The package versions are fixed in the [lockfile](../package-lock.json). The build follows the upstream [local pack workflow](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/pack-share-mount.md) and [portable receipt workflow](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/receipt-bundle.md). The gallery uses no external scripts, fonts, accounts or analytics. To inspect it without a network, run `npm run lab` and open the standalone file. Links to the public repository are optional.
