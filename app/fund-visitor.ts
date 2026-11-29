// Fund a visitor DID from the tenant/org balance so it can run VaultCheck
// store/check calls. Path: org admin assigns the visitor a role (membership),
// then fundAgent transfers credits (human org members are valid recipients).
// Usage: tsx fund-visitor.ts <visitorDid> [credits]
import {
  T3nClient,
  setEnvironment,
  loadWasmComponent,
  resolveTrustAnchor,
  eth_get_address,
  metamask_sign,
  createEthAuthInput,
  getNodeUrl,
  createOrgDataClientFromSession,
  toBaseUnits,
  formatTokens,
} from "@terminal3/t3n-sdk";
import { readFile } from "fs/promises";

setEnvironment("testnet");

const visitorDid = process.argv[2];
const credits = Number(process.argv[3] ?? 5);
if (!visitorDid) {
  console.error("usage: tsx fund-visitor.ts <visitorDid> [credits]");
  process.exit(1);
}

const deployment = JSON.parse(await readFile("deployment.json", "utf8")) as { orgDid: string };
const T3N_API_KEY = (await readFile("../secrets/t3n-api-key.txt", "utf8")).trim();
const wasmComponent = await loadWasmComponent();
const address = eth_get_address(T3N_API_KEY);
const t3n = new T3nClient({
  trustAnchor: await resolveTrustAnchor("testnet"),
  wasmComponent,
  handlers: { EthSign: metamask_sign(address, undefined, T3N_API_KEY) },
});
await t3n.handshake();
await t3n.authenticate(createEthAuthInput(address));
console.log("Tenant balance:", formatTokens((await t3n.getBalance()).available));

const orgData = createOrgDataClientFromSession(t3n, getNodeUrl());
try {
  await orgData.setRole({
    orgDid: deployment.orgDid,
    role: { role_id: "visitor", label: "VaultCheck Visitor", includes: [], grants: [] },
  });
  console.log("role 'visitor' set");
} catch (err) {
  console.log("setRole:", String((err as Error).message).slice(0, 200));
}
try {
  const res = await orgData.assignRoles({ orgDid: deployment.orgDid, granteeDid: visitorDid, roles: ["visitor"] });
  console.log("assignRoles:", JSON.stringify(res).slice(0, 200));
} catch (err) {
  console.log("assignRoles failed:", String((err as Error).message).slice(0, 300));
}

const funded = await t3n.fundAgent(visitorDid, toBaseUnits(credits), {
  note: "VaultCheck visitor onboarding",
});
console.log(`Funded ${visitorDid} with ${credits} credits, seqNo=${funded.seqNo}`);
