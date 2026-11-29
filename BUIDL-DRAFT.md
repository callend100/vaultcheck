# BUIDL DRAFT — Terminal 3 Build+Scale Agent Micro Grant (paste-ready)

**Status: DRAFT ONLY — do NOT submit without Bayu's explicit go.**
Hackathon: https://dorahacks.io/hackathon/t3-build-scale-grant
Deadline: 24 Dec 2026 22:59 WIB · Pool: $1,800 cash, top 2

---

## Project name
VaultCheck

## Tagline
Privacy-preserving eligibility agent: your profile stays in a TEE vault, programs only ever get yes/no answers.

## Description

VaultCheck is an eligibility-checking agent for airdrops, grants, and reward programs, built on the Terminal 3 Developer Platform.

Every program asks the same questions — Are you 18+? Do you live in an eligible country? Is your KYC verified and fresh? Is your ID still valid? — and today users hand over raw documents and personal data to answer them. VaultCheck flips this: the user stores their profile once inside a Terminal 3 TEE vault contract, and from then on any program (or an agent the user delegates) can only ask yes/no questions. The values never leave the enclave.

**What we built**
- A Rust TEE contract (WASM component) extending the official agent-vault-starter with 8 airdrop/grant-oriented rules: age bands (`max_age`), geo-exclusion lists (`residency_not_in`, `nationality_not_in`), `tax_residency_in`, `id_valid_min_days`, KYC freshness (`kyc_within_days`), `employment_status_in`, and `account_currency_in` — on top of the starter's age/residency/KYC/income/balance/tenure rules. 18 unit tests cover every rule.
- A visitor flow where every user gets their own DID on the T3N testnet: the VaultCheck organisation onboards and funds the visitor DID, the visitor stores their profile, then runs eligibility checks against sample programs (Global Airdrop, Testnet Rewards, EU Builder Grant, Student Builder Grant, Youth Innovation Fund, Pro Trader Program).
- A delegated-agent path: the VaultCheck agent runs checks on a user's behalf only after an explicit user grant — and still only receives booleans.
- A public demo + traction dashboard showing real usage aggregates (unique DIDs, checks run, credits consumed). No individual DIDs or profile data are ever published.

**Traction**
Live on the T3N testnet since 29 Nov 2026. Contract `z:e634322c6f666fa8a7f399a288057e3aff250b5b:vault` (id 1220). Real visitors consume real test credits (~330 credits per full store + 6-program check run). Live numbers: https://vaultcheck.surge.sh/dashboard.html

**Why Terminal 3**
Eligibility is exactly the "private data, public answer" problem TEEs solve. VaultCheck is a reusable primitive: any airdrop, grant, or gated program can plug in a rule set and get trustworthy yes/no answers without custody of user data.

## Links
- GitHub repo: https://github.com/callend100/vaultcheck
- Live demo: https://vaultcheck.surge.sh
- Traction dashboard: https://vaultcheck.surge.sh/dashboard.html
- Demo video: <TO FILL after YouTube upload>

## Team
- Bayu (M Bayu Pranata) — builder. DoraHacks: hacker79e05ea · Telegram: @Babay2904 · Discord: bayu29 · X: @janokzo

## Submission checklist (before Bayu's go)
- [ ] Demo video recorded + uploaded to YouTube @Kopikirinalone, link filled above
- [ ] Traction numbers refreshed (stats.ts run + dashboard redeployed)
- [ ] Visibility posts live (X tag @terminal3io, Telegram dev group)
- [ ] Bayu explicit go
