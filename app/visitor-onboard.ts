// Probe: can a fresh eth DID self-admit on testnet via submitUserInput
// (becomeDevTenant) and receive welcome credits? Tries without OTP first;
// if EmailNotVerified, pass OTP_EMAIL + OTP_CODE env to run the roundtrip.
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
import { readFile, writeFile, mkdir } from "fs/promises";
import { randomBytes } from "crypto";
import { existsSync } from "fs";

setEnvironment("testnet");

const keyFlag = process.argv.indexOf("--key");
let keyFile = keyFlag >= 0 ? process.argv[keyFlag + 1] : undefined;
let privateKey: string;
if (keyFile && existsSync(keyFile)) {
  privateKey = (await readFile(keyFile, "utf8")).trim();
} else {
  privateKey = "0x" + randomBytes(32).toString("hex");
  await mkdir("../secrets/demo-users", { recursive: true });
  keyFile = `../secrets/demo-users/visitor-${Date.now()}.key`;
  await writeFile(keyFile, privateKey, { mode: 0o600 });
}
console.log("key file:", keyFile);

const wasmComponent = await loadWasmComponent();
const address = eth_get_address(privateKey);
const t3n = new T3nClient({
  trustAnchor: await resolveTrustAnchor("testnet"),
  wasmComponent,
  handlers: { EthSign: metamask_sign(address, undefined, privateKey) },
});
await t3n.handshake();
const did = await t3n.authenticate(createEthAuthInput(address));
console.log("DID:", did.value);
console.log("Balance before:", formatTokens((await t3n.getBalance()).available));

const email = process.env.OTP_EMAIL;
if (email) {
  const req = await t3n.otpRequest({ emailChannel: { emailAddress: email } });
  console.log("otpRequest:", JSON.stringify(req));
  const code = process.env.OTP_CODE;
  if (!code) {
    console.log("OTP sent. Re-run with OTP_CODE=<code from inbox> to verify.");
    process.exit(0);
  }
  const ver = await t3n.otpVerify({ otpCode: code, request: { emailChannel: { emailAddress: email } } });
  console.log("otpVerify:", JSON.stringify(ver));
}

try {
  const result = await t3n.submitUserInput({
    profile: {
      first_name: "Demo",
      last_name: "Visitor",
      country_of_residence: "ID",
      ...(email ? { email_address: email } : {}),
    },
    becomeDevTenant: true,
  });
  console.log("submitUserInput:", JSON.stringify(result));
} catch (err) {
  console.log("submitUserInput failed:", String((err as Error).message).slice(0, 400));
}
console.log("Balance after:", formatTokens((await t3n.getBalance()).available));
