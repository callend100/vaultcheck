// VaultCheck demo user — simulates one fresh visitor end-to-end:
//   generate ephemeral eth key -> authenticate (own DID) -> claim() self-admit
//   (testnet credits) -> store profile in the TEE vault -> run eligibility
//   checks for every sample program -> print yes/no answers only.
// Reads contract coordinates from deployment.json (written by quickstart
// deploy). The ephemeral key is saved under ../secrets/demo-users/ so the
// same visitor can be re-run; it is a testnet-only throwaway key.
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
  formatTokens,
} from "@terminal3/t3n-sdk";
import { readFile, writeFile, mkdir } from "fs/promises";
import { randomBytes } from "crypto";
import { existsSync } from "fs";

setEnvironment("testnet");

const deployment = JSON.parse(await readFile("deployment.json", "utf8")) as {
  tenantDid: string;
  contractName: string;
  contractVersion: string;
  orgDid?: string;
  agentDid?: string;
};
const programs = JSON.parse(await readFile("programs.json", "utf8")) as {
  programs: { id: string; name: string; rules: Record<string, unknown> }[];
};

// Visitor identity: reuse --key <file> or mint a fresh throwaway key.
const keyFlag = process.argv.indexOf("--key");
let keyFile = keyFlag >= 0 ? process.argv[keyFlag + 1] : undefined;
let privateKey: string;
if (keyFile && existsSync(keyFile)) {
  privateKey = (await readFile(keyFile, "utf8")).trim();
  console.log(`Reusing visitor key from ${keyFile}`);
} else {
  privateKey = "0x" + randomBytes(32).toString("hex");
  await mkdir("../secrets/demo-users", { recursive: true });
  keyFile = `../secrets/demo-users/visitor-${Date.now()}.key`;
  await writeFile(keyFile, privateKey, { mode: 0o600 });
  console.log(`Minted fresh visitor key -> ${keyFile}`);
}

const wasmComponent = await loadWasmComponent();
const address = eth_get_address(privateKey);
const t3n = new T3nClient({
  trustAnchor: await resolveTrustAnchor("testnet"),
  wasmComponent,
  handlers: { EthSign: metamask_sign(address, undefined, privateKey) },
});

await t3n.handshake();
const did = await t3n.authenticate(createEthAuthInput(address));
console.log("Visitor DID:", did.value);

const tenant = new TenantClient({ t3n, baseUrl: getNodeUrl(), tenantDid: did.value });
try {
  const claim = await tenant.tenant.claim();
  console.log("claim():", JSON.stringify(claim));
} catch (err) {
  console.log("claim() skipped/failed (may already be admitted):", String((err as Error).message).slice(0, 200));
}
console.log("Balance:", formatTokens((await t3n.getBalance()).available), "credits");

// Store the sample profile (or --profile <file>).
const profileFlag = process.argv.indexOf("--profile");
const profile = JSON.parse(await readFile(profileFlag >= 0 ? process.argv[profileFlag + 1] : "customer.json", "utf8"));
const stored = await t3n.executeAndDecode({
  contract_id: deployment.contractName,
  contract_version: deployment.contractVersion,
  function_name: "store",
  input: profile,
});
console.log("store:", JSON.stringify(stored));

// Run every program preset; the vault answers yes/no per rule, never values.
for (const program of programs.programs) {
  const result = await t3n.executeAndDecode({
    contract_id: deployment.contractName,
    contract_version: deployment.contractVersion,
    function_name: "check",
    input: { rules: program.rules },
  });
  const answers = (result as { answers?: Record<string, boolean> }).answers ?? {};
  const eligible = Object.values(answers).every(Boolean);
  console.log(`\n${program.name}: ${eligible ? "ELIGIBLE" : "NOT ELIGIBLE"}`);
  for (const [rule, ok] of Object.entries(answers)) console.log(`  ${ok ? "yes" : "no "}  ${rule}`);
}

console.log("\nBalance after checks:", formatTokens((await t3n.getBalance()).available), "credits");
