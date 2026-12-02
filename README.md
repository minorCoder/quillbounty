# QuillBounty — On-Chain Proof-of-Work Bounty Escrow & AI Agent MCP Bridge on Gno.land

Built for **Gnome Tavern Hackathon | Gno.land** on **Onyx Testnet (`onyx-1`)**.

## Live Gno.land Onyx Testnet (`onyx-1`) Deployment & Verified On-Chain Proof

- **Live `gnoweb` Interactive UI:** https://onyx.testnets.gno.land/r/g1ypczwgczq2rkmgxc2t898tpsv5n8ecq3gj9fsv/quillbounty
- **Live Builder Leaderboard:** https://onyx.testnets.gno.land/r/g1ypczwgczq2rkmgxc2t898tpsv5n8ecq3gj9fsv/quillbounty:builders
- **Live JSON API (`vm/qrender`):** https://onyx.testnets.gno.land/r/g1ypczwgczq2rkmgxc2t898tpsv5n8ecq3gj9fsv/quillbounty:api/bounties
- **Realm Path:** `gno.land/r/g1ypczwgczq2rkmgxc2t898tpsv5n8ecq3gj9fsv/quillbounty`
- **Narrated 720p Demo Video:** https://cdn.jsdelivr.net/gh/minorCoder/quillbounty@main/quillbounty-demo.mp4

| On-Chain Action | Block Height | Transaction Hash (`onyx-1`) |
| :--- | :---: | :--- |
| **Deploy Realm (`addpkg`)** | `#1563314` | `+5P93BYqO1OYf3ClCK5P6fTR+XdOBAHCyH54LZqD/eI=` |
| **`CreateBounty` #1 (`1.0 GNOT` AI MCP Bridge)** | `#1563330` | `+OnwFtANSU8lETuosg2dAbmYoXOfDGnwYuCBksTKkb8=` |
| **`SubmitWork` on Bounty #1 (by Builder)** | `#1563340` | `m+BI8qFCD3vQS4B5dhrWOkuUhL3lZGqVRB23/uwwA50=` |
| **`ApproveSubmission` #1 (1.0 GNOT Payout + Leaderboard)** | `#1563342` | `at4FOOm4DXGWG16/VdLR/d/czCgcbbvFeLy4nEyGn9I=` |
| **`CreateBounty` #2 (`1.5 GNOT` Open Security Bounty)** | `#1563344` | `2luiumxSosDlC4qM6y/oiQt7wkEeMV+XodbpQl/YADg=` |

## What It Solves
Open-source teams, DAOs, and AI agents need a trustless way to fund engineering deliverables in native `ugnot`, verify work proofs transparently on-chain, and split payouts across contributors — **without off-chain databases or centralized escrow custodians**.

**QuillBounty** combines a stateful **Gno Realm** with a rich multi-route **`gnoweb` UI** and a zero-dependency **Model Context Protocol (MCP) Bridge**:
- **Native `ugnot` Escrow & Crowd-Funding**: Fund bounties (`CreateBounty`) or add pooled funding (`TopUpBounty`) held safely in the realm vault.
- **Interrealm v2 Security Hardening**: Uses `cur.Previous().Address()` for caller authorization, pairs `runtime.AssertOriginCall()` + `cur.Previous().IsUserCall()` before reading `unsafe.OriginSend()`, follows strict Checks-Effects-Interactions on `banker.NewBanker(banker.BankerTypeRealmSend, cur)` payouts, and uses `math/overflow` arithmetic guards.
- **Multi-Winner Split Payouts & Revision Loops**: Reviewers/arbiters can `RequestRevision` with on-chain feedback or call `ApproveSubmission` for either 100% single-winner or partial multi-winner split releases.
- **Deadline Expiry Safety Hatch**: Sponsors can always reclaim unspent `ugnot` via `RefundExpired` once `DeadlineHeight` passes.
- **On-Chain Builder Reputation Ledger**: Automatically tracks completed bounties and total `ugnot` earned per builder address.
- **Dual Human + AI Interface**: Serves interactive Markdown + clickable `txlink` buttons on `gnoweb` (`/`, `/bounty/{id}`, `/builders`) **and** structured JSON endpoints (`/api/bounties`, `/api/bounty/{id}`, `/api/builders`) consumed directly by our MCP server via ABCI `vm/qrender`.

## Architecture

```mermaid
flowchart LR
    A["Sponsor / Builder (Adena / gnokey / gnoweb)"] -- "CreateBounty / SubmitWork / ApproveSubmission" --> B["QuillBounty Gno Realm (Onyx Testnet)"]
    B -- "Native ugnot Escrow & Payouts" --> C["chain/banker Realm Vault"]
    B -- "Render() Markdown + txlink" --> D["gnoweb Interactive UI"]
    B -- "Render(:api/*) JSON via ABCI vm/qrender" --> E["QuillBounty MCP Server (Node 22)"]
    E -- "5 MCP Tools (stdio JSON-RPC 2.0)" --> F["AI Agents (Claude / Antigravity / Cursor)"]
```

## Quickstart & Verification

### 1. Run Gno Realm Tests & Static Linter
```bash
cd realm
gno test -v .
gno lint .
```

### 2. Run MCP Bridge Tests (Zero External Dependencies)
```bash
npm test
```

### 3. Connect AI Agents via MCP
```json
{
  "mcpServers": {
    "quillbounty": {
      "command": "node",
      "args": ["mcp-server/server.mjs"]
    }
  }
}
```

## Credits & Open-Source Packages
Built on [Gno.land](https://github.com/gnolang/gno) using standard community packages `gno.land/p/nt/avl/v0`, `gno.land/p/nt/mux/v0`, `gno.land/p/nt/ufmt/v0`, `gno.land/p/moul/txlink/v0`, and `gno.land/p/nt/uassert/v0`.

## License
MIT
