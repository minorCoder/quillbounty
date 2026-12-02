import test from "node:test";
import assert from "node:assert/strict";
import { handleRpcRequest, TOOLS } from "../server.mjs";
import { buildGnokeyCallCommand, buildGnowebTxLink } from "../onyx-client.mjs";

function makeMockFetch(payloadObj) {
  const b64 = Buffer.from(JSON.stringify(payloadObj), "utf8").toString("base64");
  return async () => ({
    ok: true,
    json: async () => ({ result: { response: { Data: b64 } } }),
  });
}

test("MCP initialize and tools/list expose 5 QuillBounty tools", async () => {
  const initRes = await handleRpcRequest({ jsonrpc: "2.0", id: 1, method: "initialize" });
  assert.equal(initRes.result.serverInfo.name, "quillbounty-mcp");

  const listRes = await handleRpcRequest({ jsonrpc: "2.0", id: 2, method: "tools/list" });
  assert.equal(listRes.result.tools.length, TOOLS.length);
  assert.equal(listRes.result.tools.length, 5);
});

test("MCP quillbounty_list_bounties decodes ABCI vm/qrender JSON and filters by category", async () => {
  const mockFetch = makeMockFetch({
    protocol: "QuillBounty",
    chainHeight: 1563009,
    bounties: [
      { id: 1, title: "AI Indexer", category: "ai", status: "open", remainingUgnot: 1000000 },
      { id: 2, title: "Security Review", category: "security", status: "completed", remainingUgnot: 0 },
    ],
  });

  const resp = await handleRpcRequest(
    {
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "quillbounty_list_bounties", arguments: { category: "ai" } },
    },
    { fetchImpl: mockFetch }
  );

  const parsed = JSON.parse(resp.result.content[0].text);
  assert.equal(parsed.bounties.length, 1);
  assert.equal(parsed.bounties[0].title, "AI Indexer");
});

test("Transaction builders produce valid Onyx gnokey CLI command and gnoweb txlink", () => {
  const cmd = buildGnokeyCallCommand({
    fn: "CreateBounty",
    args: ["Audit Realm", "security", "Review invariants", "", 20000],
    sendUgnot: 1000000,
  });
  assert.match(cmd, /-chainid "onyx-1"/);
  assert.match(cmd, /-send "1000000ugnot"/);
  assert.match(cmd, /-func "CreateBounty"/);

  const link = buildGnowebTxLink({
    fn: "SubmitWork",
    params: { bountyID: 1, proofURL: "https://github.com/minorCoder/quillbounty" },
  });
  assert.match(link, /^https:\/\/onyx\.testnets\.gno\.land\/r\//);
  assert.match(link, /func=SubmitWork/);
});
