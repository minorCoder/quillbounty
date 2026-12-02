#!/usr/bin/env node
/**
 * QuillBounty MCP Server (JSON-RPC 2.0 over stdio, zero external dependencies).
 * Bridges AI agents (Claude, Antigravity, Cursor) to the live QuillBounty Realm on Gno.land Onyx.
 */
import readline from "node:readline";
import {
  QUILLBOUNTY_CONFIG,
  fetchBounties,
  fetchBountyDetail,
  fetchBuilders,
  buildGnokeyCallCommand,
  buildGnowebTxLink,
} from "./onyx-client.mjs";

export const TOOLS = [
  {
    name: "quillbounty_list_bounties",
    description:
      "List live ugnot-escrowed bounties on Gno.land Onyx Testnet via ABCI vm/qrender JSON API.",
    inputSchema: {
      type: "object",
      properties: {
        category: { type: "string", description: "Optional filter: dev, ai, security, docs, design" },
        status: { type: "string", description: "Optional filter: open, completed, expired" },
      },
    },
  },
  {
    name: "quillbounty_get_bounty",
    description:
      "Fetch full specification, remaining ugnot escrow, deadline block, and all on-chain submissions for a bounty ID.",
    inputSchema: {
      type: "object",
      required: ["bountyId"],
      properties: {
        bountyId: { type: "integer", description: "Numeric bounty ID" },
      },
    },
  },
  {
    name: "quillbounty_leaderboard",
    description: "Fetch the verified on-chain Builder Reputation Leaderboard sorted by ugnot earned.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "quillbounty_build_submit_tx",
    description:
      "Build a ready-to-run gnokey command and gnoweb txlink URL to submit verifiable proof-of-work to a bounty.",
    inputSchema: {
      type: "object",
      required: ["bountyId", "proofUrl", "summary"],
      properties: {
        bountyId: { type: "integer" },
        proofUrl: { type: "string", description: "Public https:// or gno.land/ proof link" },
        commitHash: { type: "string", description: "Optional git commit hash" },
        summary: { type: "string", description: "Concise summary of deliverables" },
      },
    },
  },
  {
    name: "quillbounty_build_create_tx",
    description:
      "Build a ready-to-run gnokey command and gnoweb txlink URL to fund a new ugnot-escrowed bounty on Gno.land.",
    inputSchema: {
      type: "object",
      required: ["title", "category", "spec", "amountUgnot", "durationBlocks"],
      properties: {
        title: { type: "string" },
        category: { type: "string", enum: ["dev", "ai", "security", "docs", "design"] },
        spec: { type: "string" },
        reviewerAddr: { type: "string" },
        durationBlocks: { type: "integer" },
        amountUgnot: { type: "integer", description: "Escrow amount in ugnot (1 GNOT = 1000000 ugnot)" },
      },
    },
  },
];

export async function handleRpcRequest(req, deps = {}) {
  const fetchImpl = deps.fetchImpl || fetch;
  const cfg = deps.cfg || QUILLBOUNTY_CONFIG;

  if (req.method === "initialize") {
    return {
      jsonrpc: "2.0",
      id: req.id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "quillbounty-mcp", version: "1.0.0" },
      },
    };
  }

  if (req.method === "tools/list") {
    return { jsonrpc: "2.0", id: req.id, result: { tools: TOOLS } };
  }

  if (req.method === "tools/call") {
    const name = req.params?.name;
    const args = req.params?.arguments || {};
    try {
      let data;
      if (name === "quillbounty_list_bounties") {
        const res = await fetchBounties(cfg, fetchImpl);
        let list = res.bounties || [];
        if (args.category) list = list.filter((b) => b.category === String(args.category).toLowerCase());
        if (args.status) list = list.filter((b) => b.status === String(args.status).toLowerCase());
        data = { ...res, bounties: list };
      } else if (name === "quillbounty_get_bounty") {
        data = await fetchBountyDetail(args.bountyId, cfg, fetchImpl);
      } else if (name === "quillbounty_leaderboard") {
        data = await fetchBuilders(cfg, fetchImpl);
      } else if (name === "quillbounty_build_submit_tx") {
        const commitHash = args.commitHash || "";
        data = {
          gnokeyCommand: buildGnokeyCallCommand({
            fn: "SubmitWork",
            args: [args.bountyId, args.proofUrl, commitHash, args.summary],
            cfg,
          }),
          gnowebTxLink: buildGnowebTxLink({
            fn: "SubmitWork",
            params: {
              bountyID: args.bountyId,
              proofURL: args.proofUrl,
              commitHash,
              summary: args.summary,
            },
            cfg,
          }),
        };
      } else if (name === "quillbounty_build_create_tx") {
        const reviewerAddr = args.reviewerAddr || "";
        data = {
          gnokeyCommand: buildGnokeyCallCommand({
            fn: "CreateBounty",
            args: [args.title, args.category, args.spec, reviewerAddr, args.durationBlocks],
            sendUgnot: Number(args.amountUgnot),
            cfg,
          }),
          gnowebTxLink: buildGnowebTxLink({
            fn: "CreateBounty",
            params: {
              title: args.title,
              category: args.category,
              spec: args.spec,
              reviewerAddr,
              durationBlocks: args.durationBlocks,
            },
            sendUgnot: Number(args.amountUgnot),
            cfg,
          }),
        };
      } else {
        throw new Error(`Unknown tool: ${name}`);
      }

      return {
        jsonrpc: "2.0",
        id: req.id,
        result: {
          content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
        },
      };
    } catch (err) {
      return {
        jsonrpc: "2.0",
        id: req.id,
        result: {
          isError: true,
          content: [{ type: "text", text: `Error: ${err.message}` }],
        },
      };
    }
  }

  return {
    jsonrpc: "2.0",
    id: req.id ?? null,
    error: { code: -32601, message: `Method not found: ${req.method}` },
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const req = JSON.parse(trimmed);
      if (req.id === undefined) return; // notification
      const resp = await handleRpcRequest(req);
      process.stdout.write(JSON.stringify(resp) + "\n");
    } catch (e) {
      process.stdout.write(
        JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: e.message } }) + "\n"
      );
    }
  });
}
