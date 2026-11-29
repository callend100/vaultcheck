// VaultCheck traction stats — authenticates as the tenant, reads the
// activity log + usage, and writes ../web/stats.json for the public
// dashboard. Only aggregates are published: counts of unique DIDs, checks,
// stores, and credits consumed. No DIDs, no profile data, no secrets.
import {
  T3nClient,
  setEnvironment,
  loadWasmComponent,
  resolveTrustAnchor,
  eth_get_address,
  metamask_sign,
  createEthAuthInput,
  formatTokens,
} from "@terminal3/t3n-sdk";
import { readFile, writeFile } from "fs/promises";

setEnvironment("testnet");

const T3N_API_KEY = (await readFile("../secrets/t3n-api-key.txt", "utf8")).trim();
const wasmComponent = await loadWasmComponent();
const address = eth_get_address(T3N_API_KEY);
const t3n = new T3nClient({
  trustAnchor: await resolveTrustAnchor("testnet"),
  wasmComponent,
  handlers: { EthSign: metamask_sign(address, undefined, T3N_API_KEY) },
});

await t3n.handshake();
const did = await t3n.authenticate(createEthAuthInput(address));
console.log("Stats as tenant:", did.value);

// Page through the activity log for vault operations.
type Entry = {
  caller_type?: string;
  actor?: string;
  on_behalf_of?: string;
  function?: string;
  outcome?: string;
  custom?: Record<string, string>;
};
const entries: Entry[] = [];
for (const op of ["check", "store", "forget"]) {
  let cursor: string | undefined;
  for (let page = 0; page < 20; page++) {
    const res = (await t3n.getActivityLog({
      limit: 100,
      custom: { vault_op: op },
      ...(cursor ? { cursor } : {}),
    } as never)) as { entries: Entry[]; next_cursor?: string };
    entries.push(...res.entries);
    if (!res.next_cursor || res.entries.length === 0) break;
    cursor = res.next_cursor;
  }
}

const checks = entries.filter((e) => e.custom?.vault_op === "check");
const stores = entries.filter((e) => e.custom?.vault_op === "store");
const forgets = entries.filter((e) => e.custom?.vault_op === "forget");
const uniqueDids = new Set(
  entries.map((e) => e.on_behalf_of ?? e.actor).filter((v): v is string => Boolean(v)),
);
const eligible = checks.filter((e) => e.custom?.all_passed === "true").length;

// getUsage().entries is empty on this cluster (charges settle off-log), so
// consumption is derived from the balance: initial claim grant minus current
// available. INITIAL_CREDITS_BASE = 20,000 tokens * 1e9 base units; update
// this constant if the tenant receives a top-up. (1 token = 1e6 base units,
// verified against getBalance: 15,607,921,170 base -> "15607.92117".)
const INITIAL_CREDITS_BASE = 20_000_000_000;
let creditsConsumed = "0";
let tenantBalance = "0";
try {
  const balance = await t3n.getBalance();
  tenantBalance = formatTokens(balance.available);
  creditsConsumed = formatTokens(Math.max(0, INITIAL_CREDITS_BASE - balance.available));
} catch (err) {
  console.log("balance read failed:", String((err as Error).message).slice(0, 160));
}

const stats = {
  updated_at: new Date().toISOString(),
  contract: "vault",
  unique_dids: uniqueDids.size,
  profiles_stored: stores.length,
  eligibility_checks: checks.length,
  eligible_results: eligible,
  profiles_deleted: forgets.length,
  credits_consumed: creditsConsumed,
  tenant_balance: tenantBalance,
  note: "Aggregates only. Individual DIDs and profile data are never published.",
};

await writeFile("../web/stats.json", JSON.stringify(stats, null, 2));
console.log("Wrote ../web/stats.json:", JSON.stringify(stats));
