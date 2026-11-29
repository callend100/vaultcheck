# VaultCheck

**Privacy-preserving eligibility agent for airdrops & grants — built on Terminal 3.**

Users store a private profile (age, residency, KYC status, income band, …) in a
Terminal 3 TEE vault. Programs and agents can only ask **yes/no** eligibility
questions — the actual values never leave the enclave.

- 🌐 Live demo: https://vaultcheck.surge.sh
- 📊 Public traction dashboard: https://vaultcheck.surge.sh/dashboard.html
- 🎥 Demo video: (link after upload)

## How it works

1. **Visitor identity** — each visitor gets their own DID (eth-derived) on the
   Terminal 3 testnet and a small credit balance funded by the VaultCheck org.
2. **Store** — the visitor writes their profile into the TEE vault contract
   (`store`). Only the visitor themselves can write or delete their record.
3. **Check** — a program's rule set (e.g. "18+, not geo-blocked, KYC verified,
   ID valid ≥ 30 days") is evaluated inside the TEE. The answer is one boolean
   per rule. No values, ever.
4. **Delegated agent** — the VaultCheck agent can run checks on a user's behalf
   only after the user grants it (`fanOutGrant` → `invoke` with `pii_did`).
   The agent still only sees yes/no.

## Repo layout

| Path | What |
|---|---|
| `contract/` | Rust TEE contract (WASM component, `wasm32-wasip2`). Based on the official `agent-vault-starter`, extended with VaultCheck eligibility rules. |
| `app/` | TypeScript operator scripts: `quickstart.ts` (deploy), `demo-user.ts` (visitor flow), `fund-visitor.ts` (onboard + fund a visitor DID), `stats.ts` (traction aggregates), `programs.json` (sample program rule sets). |
| `web/` | Static demo + dashboard (Surge). |

## VaultCheck rule extensions

On top of the starter rules (`min_age`, `residency_in`, `kyc_verified`,
`id_not_expired`, `min_balance_cents`, `min_monthly_income_cents`,
`account_open_min_months`, `employed`, `nationality_in`), VaultCheck adds
airdrop/grant-oriented questions:

- `max_age` — age band upper bound
- `residency_not_in` / `nationality_not_in` — geo-exclusion lists
- `tax_residency_in` — tax residency allowlist
- `id_valid_min_days` — ID stays valid for at least N more days
- `kyc_within_days` — KYC verified within the last N days (freshness)
- `employment_status_in` — e.g. `["student"]` for student grants
- `account_currency_in` — ISO 4217 allowlist

All rules are optional and backward compatible; answers are booleans keyed by
rule name. `cargo test` in `contract/` covers every rule (18 tests).

## Run it

```bash
# Contract
cd contract && cargo test && cargo build --release --target wasm32-wasip2

# Operator (needs a T3N API key from https://www.terminal3.io/claim-page)
cd ../app && npm install
export T3N_API_KEY=...            # never commit this
npx tsx quickstart.ts --org --agent --fund-agent --register --store --grant --check --log

# Visitor flow (fresh DID -> funded by org -> store -> 6 program checks)
npx tsx demo-user.ts              # prints the visitor DID; fund it first:
npx tsx fund-visitor.ts <visitorDid> 400
npx tsx demo-user.ts --key ../secrets/demo-users/<file>.key

# Traction stats -> ../web/stats.json
npx tsx stats.ts
```

## Traction model

Every visitor is a **unique DID** consuming real test credits in the TEE
(store + checks ≈ 330 credits per full run). The public dashboard shows only
aggregates — unique DIDs, checks run, credits consumed — never individual
identities or profile data.

Built for the Terminal 3 Build+Scale Agent Micro Grant (DoraHacks).
