// VaultCheck web demo — browser flow.
// Loads the Terminal 3 SDK from a CDN bundle. If the SDK cannot run in this
// browser, the UI says so honestly and points to the CLI demo instead.
const $ = (id) => document.getElementById(id);
const SDK_URL = "https://esm.sh/@terminal3/t3n-sdk@5.44.1?bundle";

let sdk = null;
let t3n = null;
let deployment = null;
let programs = [];

function setStatus(id, msg) { $(id).textContent = msg; }

function visitorKey() {
  let key = localStorage.getItem("vaultcheck_visitor_key");
  if (!key) {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    key = "0x" + [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
    localStorage.setItem("vaultcheck_visitor_key", key);
  }
  return key;
}

async function loadDeployment() {
  try {
    deployment = await (await fetch("deployment.json")).json();
    $("contractName").textContent = deployment.contractName ?? "deploying…";
  } catch { /* placeholder until deploy */ }
  try {
    programs = (await (await fetch("programs.json")).json()).programs ?? [];
    renderPrograms();
  } catch { /* ignore */ }
}

function renderPrograms() {
  const host = $("programs");
  host.innerHTML = "";
  for (const p of programs) {
    const div = document.createElement("div");
    div.className = "result";
    div.innerHTML = `<strong>${p.name}</strong> <span class="pill">${p.id}</span><br><span class="small">${p.description}</span><br>`;
    const btn = document.createElement("button");
    btn.textContent = "Check eligibility";
    btn.disabled = true;
    btn.dataset.program = p.id;
    btn.addEventListener("click", () => runCheck(p));
    div.appendChild(btn);
    const out = document.createElement("div");
    out.id = `result-${p.id}`;
    div.appendChild(out);
    host.appendChild(div);
  }
}

function profileFromForm() {
  const income = Math.round(Number($("f_income").value || 0) * 100);
  const balance = Math.round(Number($("f_bal").value || 0) * 100);
  const kycStatus = $("f_kyc").value;
  return {
    full_name: $("f_name").value,
    date_of_birth: $("f_dob").value,
    nationality: $("f_nat").value.toUpperCase(),
    residential_address: {
      line1: "1 Demo Street",
      city: $("f_city").value,
      postcode: "10000",
      country: $("f_res").value.toUpperCase(),
    },
    email: $("f_email").value,
    phone: $("f_phone").value,
    national_id: {
      type: $("f_idtype").value,
      number: $("f_idnum").value,
      issuing_country: $("f_idcountry").value.toUpperCase(),
      expires_on: $("f_idexp").value,
    },
    kyc: kycStatus === "verified"
      ? { status: kycStatus, verified_on: $("f_kycdate").value }
      : { status: kycStatus },
    account: {
      iban: "DE89370400440532013000",
      sort_code: "12-34-56",
      account_number: "98765432",
      type: "current",
      currency: $("f_cur").value.toUpperCase(),
      opened_on: $("f_opened").value,
      balance_cents: balance,
    },
    employment: {
      status: $("f_emp").value,
      monthly_net_income_cents: income,
    },
    tax_residency: $("f_tax").value.toUpperCase(),
  };
}

async function connect() {
  const btn = $("connectBtn");
  btn.disabled = true;
  try {
    setStatus("connectStatus", "Loading Terminal 3 SDK…");
    sdk = await import(SDK_URL);
    const { T3nClient, setEnvironment, loadWasmComponent, resolveTrustAnchor, eth_get_address, metamask_sign, createEthAuthInput, TenantClient, getNodeUrl, formatTokens } = sdk;
    setEnvironment("testnet");
    const privateKey = visitorKey();
    const address = eth_get_address(privateKey);
    t3n = new T3nClient({
      trustAnchor: await resolveTrustAnchor("testnet"),
      wasmComponent: await loadWasmComponent(),
      handlers: { EthSign: metamask_sign(address, undefined, privateKey) },
    });
    setStatus("connectStatus", "Handshaking with TEE node…");
    await t3n.handshake();
    const did = await t3n.authenticate(createEthAuthInput(address));
    const balance = formatTokens((await t3n.getBalance()).available);
    let msg = `Connected.\nDID: ${did.value}\nBalance: ${balance} test credits`;
    if (Number(balance) <= 0) {
      msg += "\n\nYour DID needs test credits before it can store or check. " +
        "The VaultCheck org funds demo visitors — share your DID in the " +
        "Terminal 3 developer Telegram (t.me/terminal3developer) thread for this demo, " +
        "then reload this page. Your key is saved in this browser, so your DID stays the same.";
    }
    setStatus("connectStatus", msg);
    $("storeBtn").disabled = false;
  } catch (err) {
    console.error(err);
    setStatus("connectStatus",
      "Live TEE mode could not start in this browser.\n" +
      "Reason: " + String(err?.message ?? err).slice(0, 240) + "\n" +
      "The same flow runs from the CLI demo (see GitHub repo) and in the demo video.");
    btn.disabled = false;
  }
}

async function store() {
  const btn = $("storeBtn");
  btn.disabled = true;
  try {
    if (!deployment?.contractName) throw new Error("Contract not deployed yet — check back soon.");
    const result = await t3n.executeAndDecode({
      contract_id: deployment.contractName,
      contract_version: deployment.contractVersion,
      function_name: "store",
      input: profileFromForm(),
    });
    setStatus("storeStatus", "Stored in vault: " + JSON.stringify(result));
    document.querySelectorAll("[data-program]").forEach((b) => (b.disabled = false));
  } catch (err) {
    setStatus("storeStatus", "Store failed: " + String(err?.message ?? err).slice(0, 300));
    btn.disabled = false;
  }
}

async function runCheck(program) {
  const out = $(`result-${program.id}`);
  out.innerHTML = '<span class="small">Asking the vault…</span>';
  try {
    const result = await t3n.executeAndDecode({
      contract_id: deployment.contractName,
      contract_version: deployment.contractVersion,
      function_name: "check",
      input: { rules: program.rules },
    });
    const answers = result?.answers ?? {};
    const eligible = Object.values(answers).every(Boolean);
    const rows = Object.entries(answers)
      .map(([rule, ok]) => `<div><span class="${ok ? "yes" : "no"}">${ok ? "yes" : "no"}</span> · ${rule}</div>`)
      .join("");
    out.innerHTML = `<div class="result"><strong>${eligible ? "ELIGIBLE" : "NOT ELIGIBLE"}</strong>${rows}<div class="small">Only yes/no answers left the vault — no values were revealed.</div></div>`;
  } catch (err) {
    out.innerHTML = `<span class="no">Check failed:</span> <span class="small">${String(err?.message ?? err).slice(0, 300)}</span>`;
  }
}

$("connectBtn").addEventListener("click", connect);
$("storeBtn").addEventListener("click", store);
loadDeployment();
