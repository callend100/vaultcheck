# Terminal 3 Build+Scale Agent Micro Grant — BUILD LOG

**Hackathon:** Terminal 3 Build+Scale Agent Micro Grant (DoraHacks)
**Page:** https://dorahacks.io/hackathon/t3-build-scale-grant
**Pool:** $1,800 cash, top 2 builders. T3 credits subsidized during program. Top teams → Google Cloud referral ($100K+ GCP credits).
**Deadline:** 24 Dec 2026 15:59 UTC = **22:59 WIB**
**Account:** DoraHacks callend100@gmail.com / hacker79e05ea

## Judging criteria (verified 29 Nov 2026 via ainave + competehub mirrors; DoraHacks page itself returns HTTP 405 to text fetch — live browser re-verify still pending)

- **Traction (80%):** highest user adoption during the period — measured by **credits consumed across unique DIDs** + submitted user dashboard / analytics / proof.
- **Visibility (20%):** online hype — follow Terminal 3 on X, participate in developer Telegram group, social impressions/engagement. Tag @terminal3io.
- Rules: AI-assisted builds allowed, but pure AI-generated code without real execution + user adoption is discouraged. Existing builds allowed if integrated with Terminal 3 Developer Platform SDK.
- Submission requirements: GitHub/GitLab/Bitbucket repo link + demo video.

## Readiness check (29 Nov 2026)

| Item | Status |
|---|---|
| Rust toolchain | ✅ Installed rustup minimal, cargo 1.100.1 / rustc 1.100.1 |
| WASM target | ✅ wasm32-wasip2 added |
| Node | ✅ v24.22.1 |
| T3N SDK | ⏳ `@terminal3/t3n-sdk` (npm, latest — do not pin) |
| T3N API key + test credits | ❌ Needs claim at https://www.terminal3.io/claim-page (email sign-in, interactive browser — shown ONCE, must be captured to file immediately) |
| Agent's own key + credits | ❌ Second claim needed for the agent identity (separate balance; common InsufficientCreditError cause if skipped) |
| Organisation | ❌ Created via SDK after first authenticated connection |
| Reference contract | github.com/Terminal-3/agent-vault-starter (official walkthrough repo) |

## Concept (chosen 29 Nov 2026)

**VaultCheck — privacy-preserving eligibility agent for airdrops & grants.**

Why this fits the judging criteria:
- Traction (80%): every visitor gets their own DID, stores a private profile in the TEE vault (age, residency, KYC status, income band), and the agent answers yes/no eligibility checks for sample programs. Each user = unique DID consuming credits; a public analytics dashboard shows unique DIDs + checks run (the exact proof the criteria ask for).
- Audience fit: Bayu's crypto/airdrop community is the natural first user base — real users, not synthetic calls.
- Builds directly on the official agent-vault-starter contract (store/check/forget) — real TEE execution, not a mock.
- Visibility (20%): X posts tagging @terminal3io + developer Telegram group (t.me/terminal3developer) participation.

## Progress

- 29 Nov: screening read, criteria verified via mirrors, docs read (quickstart, claim, dev-env, write-contract, register-contract, invoke-contract, create-organisation), Rust + wasm target installed.
- 29 Nov: SDK @terminal3/t3n-sdk@5.44.1 installed in app/; reference contract cloned to contract/, `cargo test` 11/11 PASS, WASM component built (228 KB, target/wasm32-wasip2/release/agent_vault_starter.wasm). quickstart.ts written with full flow (connect → org → agent → fund → register → store → grant → check → log), type-checks clean, runtime guard verified.
- **BLOCKED on browser step:** claim T3N API key at https://www.terminal3.io/claim-page — email sign-in, key shown ONCE (must be saved to ~/workspace/terminal3/secrets/t3n-api-key.txt immediately, chmod 600, never printed). Use callend100@gmail.com (new garapan email rule). The org-created agent mints its own key via SDK, so one claim should suffice.
- Next after key: run quickstart flow end-to-end on testnet; extend contract rules for eligibility checks; build public web demo (each visitor own DID) + traction dashboard; GitHub repo callend100; demo video YouTube @Kopikirinalone; visibility posts (X tag @terminal3io, TG group); BUIDL submit (target well before 24 Dec 22:59 WIB).
- Pending live verifications (browser): DoraHacks hackathon page (405 via fetch), claim-page sign-in, YouTube upload, BUIDL submit.
