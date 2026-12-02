export const QUILLBOUNTY_CONFIG = {
  chainId: process.env.GNO_CHAIN_ID || "onyx-1",
  rpcUrl: process.env.GNO_RPC_URL || "https://rpc.onyx.testnets.gno.land:443",
  gnowebUrl: process.env.GNO_WEB_URL || "https://onyx.testnets.gno.land",
  realmPath:
    process.env.QUILLBOUNTY_REALM ||
    "gno.land/r/g1ypczwgczq2rkmgxc2t898tpsv5n8ecq3gj9fsv/quillbounty",
};

/**
 * Query a Gno.land realm Render(route) endpoint over JSON-RPC ABCI vm/qrender.
 */
export async function queryRealmRender(route = "", cfg = QUILLBOUNTY_CONFIG, fetchImpl = fetch) {
  const payload = `${cfg.realmPath}:${route}`;
  const hexData = "0x" + Buffer.from(payload, "utf8").toString("hex");
  const url = `${cfg.rpcUrl.replace(/\/$/, "")}/abci_query?path=%22vm/qrender%22&data=${hexData}`;

  const res = await fetchImpl(url, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`Onyx RPC HTTP ${res.status}`);
  const body = await res.json();
  const resp = body?.result?.response;
  const base = resp?.ResponseBase || resp;
  if (!base) throw new Error("Malformed ABCI response");
  if (base.Error) throw new Error(base.Error.value || JSON.stringify(base.Error));
  const rawBase64 = base.Data || base.Value || "";
  if (!rawBase64) return "";
  return Buffer.from(rawBase64, "base64").toString("utf8");
}

export async function fetchBounties(cfg = QUILLBOUNTY_CONFIG, fetchImpl = fetch) {
  const raw = await queryRealmRender("api/bounties", cfg, fetchImpl);
  return JSON.parse(raw);
}

export async function fetchBountyDetail(bountyId, cfg = QUILLBOUNTY_CONFIG, fetchImpl = fetch) {
  const raw = await queryRealmRender(`api/bounty/${Number(bountyId)}`, cfg, fetchImpl);
  return JSON.parse(raw);
}

export async function fetchBuilders(cfg = QUILLBOUNTY_CONFIG, fetchImpl = fetch) {
  const raw = await queryRealmRender("api/builders", cfg, fetchImpl);
  return JSON.parse(raw);
}

export function buildGnokeyCallCommand({
  fn,
  args = [],
  sendUgnot = 0,
  keyName = "<your-key>",
  cfg = QUILLBOUNTY_CONFIG,
}) {
  const parts = [
    "gnokey maketx call",
    `-pkgpath "${cfg.realmPath}"`,
    `-func "${fn}"`,
    ...args.map((a) => `-args "${String(a).replace(/"/g, '\\"')}"`),
  ];
  if (sendUgnot > 0) parts.push(`-send "${sendUgnot}ugnot"`);
  parts.push(
    '-gas-fee "1000000ugnot"',
    '-gas-wanted "5000000"',
    `-chainid "${cfg.chainId}"`,
    `-remote "${cfg.rpcUrl}"`,
    `-broadcast "${keyName}"`
  );
  return parts.join(" ");
}

export function buildGnowebTxLink({ fn, params = {}, sendUgnot = 0, cfg = QUILLBOUNTY_CONFIG }) {
  const relPath = cfg.realmPath.replace(/^gno\.land/, "");
  const q = new URLSearchParams({ func: fn });
  for (const [k, v] of Object.entries(params)) {
    q.set(k, String(v));
  }
  if (sendUgnot > 0) q.set(".send", `${sendUgnot}ugnot`);
  return `${cfg.gnowebUrl.replace(/\/$/, "")}${relPath}$help&${q.toString()}`;
}
