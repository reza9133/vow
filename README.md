# Vow: a bond behind the words on your web page

A GenLayer Intelligent Contract. Projects make promises in public text (license terms, refund
policy, data policy, token supply) and can rewrite that text whenever they like. With Vow an
author lists promises their page makes and **locks GEN behind each one**. If a promise quietly
disappears or gets weaker, anyone can challenge it, GenLayer validators read the page, and the
bond is slashed unless the page is repaired in time.

Target: **GenLayer Studionet**, GenVM runner `v0.6.0-rc16` (`# v0.4.0` contract header).

## Changes since 1.0.0

| Problem | Now |
| --- | --- |
| The leader's proof passage was only checked for presence, so an unrelated one could be stored | Every validator audits each passage against its promise, in place on the page |
| A passage could cut a word and invert it ("ever sell" from "never sell") | Passages must sit on the page in whole words |
| A proof stayed visible after its wording changed or the promise was accused | A proof belongs to one wording of a standing promise |
| An author could wait out a case and keep the bond | Cases never lapse into "not slashed" by waiting a few days; anyone is paid to settle |
| A challenge stake could equal the bond, pricing challengers out | Stake is at most a tenth of the bond |
| Weaker wording could bind after two minutes | Notice window is at least one day |
| Small rewordings could drift, or swap the promise for another subject | Compared with the current and the original wording; another subject is rejected |
| An outage of a few minutes could slash a bond | An unreadable page is never slashed within a day of the challenge |
| Text planted by a visitor could force a slash | Instructions found during a challenge are ignored |
| Anyone could bond a page and look like its owner | Owner marker checked in code; unverified vows are labelled |
| Exceptions past 8,000 characters went unseen; script-rendered text could be missed | Whole page up to 16,000 characters, read after scripts run |

The storage layout changed: **1.2.0 must be deployed as a new contract**, and the address at the
end of this file replaced.

## Where GenLayer's AI does the work

| Judgment | What validators do | Guard |
| --- | --- | --- |
| **Activation**: does the page state every promise? | Each node renders the page and judges it | A "yes" comes with a passage, which every validator audits (below) |
| **Challenge / settlement**: is the promise still kept? | `kept`, `broken` or `unreadable` | A `kept` passage is audited the same way |
| **Proof audit**: does the leader's passage support its promise? | Each validator reads *that* passage in its place on its own copy of the page | Code first requires it on the page in whole words |
| **Amendment**: is it the same promise, and at least as strong? | `stronger`, `weaker` or `unrelated`, against the current and original wording | Decides the delay, or rejects a swap |
| **Manipulation**: is any text talking to the judges? | Flagged at activation and amendment, ignored during a challenge | An author's text is refused; a visitor's text cannot cost a bond |

The model never writes a number and never moves money. It returns a closed verdict, and
deterministic code does the rest. Validators re-run the judgment themselves and agree on the
verdict; they do not rubber-stamp the leader's answer.

A validator agreeing that a promise is stated is not enough: the leader's passage is what gets
stored as proof, so that exact passage must pass the audit. An unrelated passage, one swapped
from another promise, a fragment that drops a negation, or one the surrounding text reverses is
voted down. A stored proof belongs to one wording (`proven_wording`) and exists only while the
promise is standing.

If the judges cannot produce a usable verdict, the transaction reverts: nothing is charged and
nothing changes.

## Lifecycle

```mermaid
stateDiagram-v2
    [*] --> draft: create_vow (bonds locked)
    draft --> closed: cancel_vow (bonds back)
    draft --> live: activate (page states every promise)
    live --> live: challenge / kept (stake to author)
    live --> accused: challenge / broken or unreadable
    accused --> live: settle / kept (page repaired)
    accused --> broken: settle / still not kept (slash)
    accused --> live: drop_case (no verdict for 30 days)
    live --> closed: reclaim (after the term)
```

`accused` and `broken` are states of a single promise; the vow and its other promises stay live.

## Money rules

| Event | Result |
| --- | --- |
| Challenge, promise kept | Challenger's stake goes to the author |
| Settlement, still not kept | Challenger: stake + **50%** of the bond. Whoever settled: **10%** (never the author). The rest is burned |
| Found `broken`, kept at settlement, and the proving passage had left the page | Challenger: stake + **10%** of the bond. Promise stands with 90% |
| Found `broken`, kept at settlement, but the proving passage never left | Stake returned, bond untouched |
| Found `unreadable`, readable again | Stake returned, bond untouched |
| Page unreadable within 24 hours of the challenge | Nothing can be slashed yet; settle again later |
| No verdict for 30 days after the cure window | `drop_case`: stake returned, no penalty |
| Term over, no open case | Author reclaims every unslashed bond |

The settler share exists so that a friend of the author cannot shield a broken promise by
challenging it first: anyone else is paid to close the case. An author who controls every wallet
involved still burns at least 40%.

All money moves through an internal ledger. `deposit()` is the only payable method;
`withdraw()` pays out. `get_accounting()` shows that the balance covers
credits + bonds + stakes + burned.

## Owner verification

Put `vow-owner:0xYourAddress` in the visible text of the page before `activate`. Code on every
validator looks for it and the vow is stored as `owner_verified`. Anyone may still bond any page
(a third party can underwrite a claim with its own money), but such a vow says it is unverified.
Integrators that need the owner's own commitment should require `owner_verified`.

## Amendments

`amend(vow_id, number, new_text)` rewords a promise; it never takes effect immediately:

- validators compare the new wording with the binding one **and** the original one;
- at least as strong as both: binds after the *cure window* (time to update the page);
- anything else about the same matter: binds after the *notice window*, one day or more;
- about another matter: rejected;
- until then the old wording binds, and a challenge is judged against whatever binds at that moment;
- restating the current wording withdraws a pending amendment.

A newly binding wording has no proof until validators have seen it on the page
(`check_promise` reports `verified: false`); a challenge will show whether the page states it.

## Interface

Write methods:

| Method | Caller |
| --- | --- |
| `deposit()` (payable), `withdraw()` | anyone |
| `create_vow(vow_id, title, url, promises, bond_per_promise_wei, challenge_stake_wei, cure_seconds, notice_seconds, term_seconds)` | author |
| `activate(vow_id)`, `cancel_vow(vow_id)`, `amend(vow_id, number, new_text)`, `reclaim(vow_id)` | author |
| `challenge(vow_id, number)` | anyone but the author |
| `settle(vow_id, number)` | anyone, after the cure window |
| `drop_case(vow_id, number)` | anyone, 30 days after the cure window |

`promises` is one string with one promise per line (1 to 5). Promise numbers start at 1.

Views: `get_info`, `get_vow`, `list_vows`, `get_available_credit`, `get_accounting`, and
`check_promise(vow_id, number, at)` which returns, for unix time `at`, the binding `wording`,
`standing`, `verified` with its `proof`, and `owner_verified` (for front ends and other contracts).

`get_vow` returns stored values: from `pending_at` on, `pending_text` is the binding wording even
though `text` has not been rewritten yet.

Limits: bond per promise >= 0.001 GEN; stake >= 0.0001 GEN and <= bond / 10; cure window
2 minutes to 30 days; notice window 1 to 30 days and >= cure; term 10 minutes to 365 days; page
text at most 16,000 characters.

## Deploy on Studionet

**Studio UI:** open GenLayer Studio, add `contracts/vow.py`, deploy it (no constructor
arguments) and copy the address.

**Script:**

```bash
python -m pip install -r requirements.txt
python scripts/live_e2e.py --deploy        # deploys, then runs the live test
```

## Live end-to-end test

```bash
scripts/run_live_e2e.sh --deploy            # offline gate + deploy + live run
scripts/run_live_e2e.sh --address 0xYourContract
python scripts/live_e2e.py --address 0xYourContract --check-only   # read-only smoke check
```

On Windows PowerShell run `python scripts/preflight.py` and then `python scripts/live_e2e.py ...`.

The run creates three throwaway accounts (keys in `.live/`, git-ignored), funds them with the
Studionet faucet call and reads a real page: the MIT license of jQuery at tag 3.7.1. It refuses
two bad vows, activates a good one, survives a challenge on a kept promise, amends wordings,
rejects a swapped subject, then challenges a wording the page does not satisfy and slashes it,
fires nine calls that must revert, waits for the term to end, reclaims and withdraws. Expect 35 to 45 minutes with the default
30-minute term (`--term-seconds` changes it).

A Markdown and a JSON report are written to `reports/`, with explorer links. Pass/fail comes from
contract state, not from receipts. Checks marked *(model-dependent)* depend on what the real
validators answered; the others must pass regardless.

## Offline tests

```bash
python scripts/preflight.py
```

Runs lint, checks the ABI against `artifacts/vow.abi.json` and runs every Direct Mode test against
the real GenVM SDK with a mocked page and model: lifecycle and payouts, forged leader results and
validator disagreement, delimiter and hidden-text injection, a randomised state-machine test of
every ledger invariant, and a rehearsal of the live script on a simulated chain. The first run
downloads the pinned GenVM runner.

## Security notes and limitations

- **Cloaking.** A page owner who serves validators something other than what readers see can
  defeat any web-reading contract. Prefer a host the author cannot script per request (for
  example a raw file on a repository's main branch). A URL that can never change (a git tag, a
  content hash) cannot break either, so bond the page people actually read. The live test uses a
  tagged URL only to keep the test repeatable.
- **Meaning is decided by models.** Verdicts, proof audits and comparisons are LLM judgments
  agreed by validator majority; code guarantees only that quoted words are on the page. Write
  short, concrete promises.
- **Watchers are needed.** A promise broken and restored without anyone challenging it costs
  nothing, and no challenge can be opened after the term.
- **Judges can disagree with themselves.** No finder share is paid while the proving passage is
  still on the page, so a promise weakened only by an exception added elsewhere pays no finder
  share if repaired.
- **The owner marker proves control of the page text,** not who the company behind it is.
- **Prompt injection** is mitigated (fenced data, invisible characters stripped, closed verdicts,
  quote check, per-validator audit), not eliminated.
- **Long pages:** over 16,000 characters the page counts as unreadable, because judging a part of
  it would miss an exception written further down. Point the vow at the specific document.
- Vow is an economic commitment device, not a legal contract.

## Layout

```
contracts/vow.py          the Intelligent Contract
artifacts/vow.abi.json    ABI produced by the pinned SDK
scripts/live_e2e.py       live run (live_chain.py: network, live_report.py: report)
scripts/preflight.py      offline release gate
tests/direct/             Direct Mode tests
```

## Live deployment and web app

Studionet contract: [`0xEcad69c16e010801732377278c4A2fe6b4885D53`](https://explorer-studio.genlayer.com/address/0xEcad69c16e010801732377278c4A2fe6b4885D53)

Live E2E report (v1.2.0): [`reports/live-e2e-20270101T072926Z.md`](reports/live-e2e-20270101T072926Z.md) (`50/50` checks passed).

The React frontend is in `web/` (see `web/README.md`). Cloudflare Pages: root directory `web`, build command `npm run build`, output `dist`.
