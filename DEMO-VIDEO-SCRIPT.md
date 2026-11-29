# VaultCheck — Demo Video Script (target ≤ 3 min)

Record: screen capture of terminal + browser (vaultcheck.surge.sh).
Upload: YouTube @Kopikirinalone, then paste link into BUIDL-DRAFT.md + web/index.html.

## Shot list

1. **Hook (0:00–0:15)** — Browser on https://vaultcheck.surge.sh
   "Every airdrop asks for your documents. VaultCheck answers eligibility questions without ever revealing your data — powered by Terminal 3's TEE."

2. **The problem (0:15–0:35)** — Show a sample program rule set (programs.json / web UI program cards).
   "Programs ask: 18 or older? Not in a blocked country? KYC fresh? ID valid? Normally you'd upload your passport to answer that."

3. **Visitor flow — new DID (0:35–1:10)** — Terminal:
   `npx tsx demo-user.ts` → fresh DID minted. Then `npx tsx fund-visitor.ts <DID> 400` → org funds the visitor.
   "Every visitor gets their own DID on the Terminal 3 testnet. The VaultCheck org onboards and funds them with test credits."

4. **Store profile (1:10–1:35)** — `demo-user.ts --key ...` store step.
   "The profile goes into the TEE vault contract. Only the visitor can write or delete it. Not even we can read it."

5. **Eligibility checks (1:35–2:15)** — 6 program results print (ELIGIBLE / NOT ELIGIBLE + per-rule yes/no).
   "Six sample programs, six answers — and only yes or no ever comes out. The vault never reveals a single value."

6. **Delegated agent (2:15–2:35)** — `quickstart.ts --check --log` output: agent checks on behalf, activity log labels.
   "With the user's grant, our agent can run checks for them — still yes/no only. Every call is in the activity log."

7. **Dashboard (2:35–2:50)** — https://vaultcheck.surge.sh/dashboard.html
   "Real traction, public aggregates: unique DIDs, checks run, credits consumed. No personal data published, ever."

8. **Close (2:50–3:00)**
   "VaultCheck — private data, public answers. Built on Terminal 3. Repo and demo links below."

## Pre-record checklist
- [ ] Fresh visitor key ready (demo-user mints one automatically)
- [ ] Tenant balance ≥ 1,000 credits (top-up via Ian if needed)
- [ ] stats.ts refreshed + dashboard redeployed right before recording
- [ ] Terminal font large enough to read at 1080p
