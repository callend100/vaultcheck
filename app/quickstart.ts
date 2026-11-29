// VaultCheck — Terminal 3 ADK walkthrough, assembled from official docs.
// Keys come from environment only. Never hardcode, never commit.
// Run order: (no flag = connect) → --org --agent --fund-agent → --register → --store → --grant → --check → --log
import {
  T3nClient,
  setEnvironment,
  loadWasmComponent,
  resolveTrustAnchor,
  eth_get_address,
  metamask_sign,
  createEthAuthInput,
  TenantClient,
  getNodeUrl,
  getContractVersion,
  fanOutGrant,
  invoke,
  toBaseUnits,
  formatTokens,
  createOrgDataClientFromSession,
  type BoundGrant,
} from "@terminal3/t3n-sdk";
import { readFile, writeFile } from "fs/promises";

setEnvironment("testnet");

const T3N_API_KEY = process.env.T3N_API_KEY;
if (!T3N_API_KEY) {
  console.error("T3N_API_KEY not set. Claim at https://www.terminal3.io/claim-page first.");
  process.exit(1);
}

const wasmComponent = await loadWasmComponent();
const address = eth_get_address(T3N_API_KEY);

const t3n = new T3nClient({
  trustAnchor: await resolveTrustAnchor("testnet"),
  wasmComponent,
  handlers: { EthSign: metamask_sign(address, undefined, T3N_API_KEY) },
});

await t3n.handshake();
const did = await t3n.authenticate(createEthAuthInput(address));
const tenantDid = did.value;
console.log("Connected as:", tenantDid);
console.log("Balance:", formatTokens((await t3n.getBalance()).available), "credits");

const tenant = new TenantClient({ t3n, baseUrl: getNodeUrl(), tenantDid });
await tenant.tenant.me();
console.log("TenantClient ready.");

// --- Organisation + agent (guarded, not idempotent) ---
let orgDid = process.env.ORG_DID;
if (process.argv.includes("--org") && !orgDid) {
  orgDid = (await t3n.createOrganisation("VaultCheck")).value;
  console.log(`Created organisation ${orgDid} — save: ORG_DID=${orgDid}`);
}
if (!orgDid) {
  const orgs = (await t3n.myOrgs()).map((d) => d.value);
  if (orgs.length) { orgDid = orgs[0]; console.log("Using existing org:", orgDid); }
}

let agentDid = process.env.AGENT_DID;
if (process.argv.includes("--agent") && orgDid && !agentDid) {
  const agent = await t3n.createAgent(orgDid, "VaultCheck Agent");
  agentDid = agent.agentDid.value;
  // apiKey shown once — write straight to secrets file, never print
  await writeFile("../secrets/agent-api-key.txt", agent.apiKey, { mode: 0o600 });
  console.log(`Created agent ${agentDid} — apiKey saved to ../secrets/agent-api-key.txt`);
}

if (process.argv.includes("--fund-agent") && agentDid) {
  await t3n.fundAgent(agentDid, toBaseUnits(5));
  console.log(`Funded ${agentDid} with 5 credits`);
}

if (orgDid) {
  const orgData = createOrgDataClientFromSession(t3n, getNodeUrl());
  const { agents } = await orgData.listAgents({ orgDid });
  console.log("Agents:", agents.map((a) => `${a.name} (${a.did})`));
}

// --- Contract registration ---
const WASM_PATH = "../contract/target/wasm32-wasip2/release/agent_vault_starter.wasm";
const CONTRACT_TAIL = "vault";
const CONTRACT_VERSION = "0.2.0";
const tenantId = tenantDid.slice("did:t3n:".length);
const contractName = `z:${tenantId}:${CONTRACT_TAIL}`;

if (process.argv.includes("--register")) {
  let contractId: number | undefined;
  try {
    const result = await tenant.contracts.register({
      tail: CONTRACT_TAIL,
      version: CONTRACT_VERSION,
      wasm: await readFile(WASM_PATH),
    });
    contractId = result.contract_id;
    console.log(`registered ${contractName} as contract id ${contractId} — CONTRACT_ID=${contractId}`);
  } catch (err) {
    if (!/not higher than current version/i.test(String((err as Error).message))) throw err;
    console.log(`${contractName} ${CONTRACT_VERSION} already registered.`);
  }
  if (contractId !== undefined) {
    const acl = { writers: { only: [contractId] }, readers: { only: [contractId] } };
    try {
      await tenant.maps.create({ tail: "vault", visibility: "private", ...acl });
      console.log(`created map z:${tenantId}:vault for contract id ${contractId}`);
    } catch (err) {
      if (!/already.?exists/i.test(String((err as Error).message))) throw err;
      await tenant.maps.update("vault", acl);
      console.log(`map z:${tenantId}:vault already existed — granted to contract id ${contractId}`);
    }
  }
}

const contractVersion: string = (await getContractVersion(getNodeUrl(), contractName).catch(() => CONTRACT_VERSION)) ?? CONTRACT_VERSION;

// --- Store / grant / check ---
if (process.argv.includes("--store")) {
  const customer = JSON.parse(await readFile("customer.json", "utf8"));
  const stored = await t3n.executeAndDecode({
    contract_id: contractName,
    contract_version: contractVersion,
    function_name: "store",
    input: customer,
  });
  console.log("store:", stored);
}

if (process.argv.includes("--grant") && agentDid) {
  await t3n.updateMemberDelegation(
    fanOutGrant<BoundGrant>(
      { grantee: agentDid, contract_id: contractName, scopes: [], allowed_hosts: [] },
      ["check"],
    ),
  );
  console.log(`granted ${agentDid} → ${contractName}:check`);
}

if (process.argv.includes("--check")) {
  const agentApiKey = process.env.AGENT_API_KEY ?? (await readFile("../secrets/agent-api-key.txt", "utf8")).trim();
  const result = await invoke({
    baseUrl: getNodeUrl(),
    apiKey: agentApiKey,
    request: {
      contract_id: contractName,
      contract_version: contractVersion,
      function_name: "check",
      pii_did: tenantDid,
      input: {
        rules: {
          min_age: 18,
          residency_in: ["GB", "IE"],
          kyc_verified: true,
          id_not_expired: true,
          min_monthly_income_cents: 300000,
          account_open_min_months: 12,
        },
      },
    },
  });
  console.log("check:", JSON.stringify(result));
}

if (process.argv.includes("--log")) {
  const page = await t3n.getActivityLog({ limit: 20, custom: { vault_op: "check" } });
  for (const e of page.entries) {
    console.log(e.caller_type, e.actor, "for", e.on_behalf_of, e.function, e.outcome, e.custom);
  }
}

// Persist public deployment coordinates for demo-user.ts / stats.ts / web.
await writeFile(
  "deployment.json",
  JSON.stringify(
    {
      tenantDid,
      contractName,
      contractVersion,
      ...(orgDid ? { orgDid } : {}),
      ...(agentDid ? { agentDid } : {}),
      updated_at: new Date().toISOString(),
    },
    null,
    2,
  ),
);
console.log("Wrote deployment.json");
