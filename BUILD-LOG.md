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
| T3N SDK | ✅ `@terminal3/t3n-sdk@5.44.1` installed in app/ |
| T3N API key + test credits | ✅ Claimed 29 Nov 23:04 WIB (20,000 credits) → secrets/t3n-api-key.txt (chmod 600) |
| Agent's own key + credits | ✅ Agent created via SDK, apiKey in secrets/agent-api-key.txt, funded from tenant |
| Organisation | ✅ "VaultCheck" org created via SDK |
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

## Deploy session (29 Nov 2026, 23:02–23:20 WIB)

- **API key claimed** 23:04 WIB (20,000 test credits) → `secrets/t3n-api-key.txt` (chmod 600). Tenant DID: `did:t3n:e634322c6f666fa8a7f399a288057e3aff250b5b`.
- **Contract extended (v0.2.0):** 8 new eligibility rules in `contract/src/logic.rs` — `max_age`, `residency_not_in`, `nationality_not_in`, `tax_residency_in`, `id_valid_min_days`, `kyc_within_days`, `employment_status_in`, `account_currency_in` (+ `days_from_civil` helper). `cargo test` **18/18 PASS**. WASM rebuilt (235,770 bytes).
- **Deployed to T3N testnet:** org `did:t3n:f72a9c0be4ad97156c386f2fd32b0891801a3e71`, agent `did:t3n:cd839e166086704e7877358dd529ff6fc864261a` (funded 5 credits), contract `z:e634322c6f666fa8a7f399a288057e3aff250b5b:vault` **id 1220** v0.2.0, map created. Full flow verified: store → grant → delegated agent check (6/6 true) → activity log labels.
- **Visitor onboarding (traction model):** fresh eth DID → org `assignRoles` → `fundAgent` (human org members are valid recipients; `setRole` itself failed — role needs a grant — but assignment + funding worked). Self-admit via `submitUserInput(becomeDevTenant)` needs verified email; OTP email to callend100 never arrived (testnet mail may not deliver) — org-funding is the working path. **Cost: ~330 credits per visitor** (store + 6 checks; ~47/execute). Tenant balance after session: ~15,608 credits → ~47 more visitors. Top-up: Ian Chong (DevRel) offered credits by email reply with DID — draft at `IAN-REPLY-DRAFT.md`, Bayu sends.
- **Visitor E2E verified:** DID `did:t3n:6363b276448ac5f0498a4f9c11c47098398ad678` stored profile + ran all 6 program presets (Global Airdrop ELIGIBLE, Testnet Rewards ELIGIBLE, EU/Student/Youth/Pro NOT ELIGIBLE for the GB sample profile — correct: residency GB ∉ EU list, employed not student, age 36 > 35, balance < threshold).
- **Web demo + dashboard LIVE:** https://vaultcheck.surge.sh + /dashboard.html (Surge, callend100 account). `stats.ts` writes aggregates (unique DIDs, checks, credits consumed = 20,000 − tenant balance; getUsage entries are empty on this cluster). Stats at deploy: 2 DIDs, 5 stores, 12 checks, 4,392 credits consumed. Browser SDK flow (esm.sh CDN) is scaffolded but **not yet verified in a real browser** — needs a browser-task check; CLI flow is the proven path.
- **GitHub:** https://github.com/callend100/vaultcheck (public; secrets/ gitignored, verified no key files tracked).
- **BUIDL draft:** `BUIDL-DRAFT.md` (paste-ready; NOT submitted — needs Bayu's go + demo video link).
- **Demo video:** script at `DEMO-VIDEO-SCRIPT.md` (≤3 min, 8 shots). Recording pending.
- **Remaining:** (1) Bayu sends Ian reply for credit top-up; (2) record + upload demo video (YouTube @Kopikirinalone); (3) visibility posts — X tag @terminal3io + Telegram dev group t.me/terminal3developer (join + share demo); (4) verify web browser flow via browser task; (5) refresh stats periodically (cron candidate); (6) BUIDL submit after Bayu's go (deadline 24 Dec 22:59 WIB).
