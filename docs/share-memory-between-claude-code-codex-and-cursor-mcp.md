# How to Share Long-Term Memory Between Claude Code, Codex CLI, and Cursor Locally via MCP

Modern AI-assisted development rarely happens inside a single tool. You might brainstorm system architecture in **ChatGPT** or **Claude Web**, run deep multi-file refactors in **Claude Code**, debug a tricky test failure in **OpenAI Codex CLI**, and polish UI interactions in **Cursor**.

The catch: **none of these agents share memory**. Every time you switch tools—or even start a fresh session a week later—you end up re-explaining past trade-offs, schema constraints, or bug root causes from scratch.

Cloud-based "AI memory" services try to solve this by uploading your prompts and code snippets to a hosted vector database for $15–$20/month. If you work on proprietary codebases—or simply prefer fast, deterministic, offline tools—you can give every agent a **shared local memory over SQLite FTS5** using the **Model Context Protocol (MCP)**.

---

## Why Local SQLite FTS5 Beats Cloud Vector Memory for Coding Logs

1. **Exact identifier recall**: Developers search for exact symbols, error codes, table names, and flags (`SQLITE_OPEN_READ_ONLY`, `busy_timeout`, `wh_3ya8s...`). BM25 prefix-indexed FTS5 (paired with CJK/English tokenization) finds exact technical terms in **< 10 ms** without embedding hallucinations or API latency.
2. **Zero cloud exposure & automatic secret redaction**: Coding transcripts routinely contain `.env` values, internal endpoints, and stack traces. Keeping the database in a local `vault.db` file—and scrubbing token shapes (`sk-...`, `ghp_...`, Bearer tokens) at the MCP output boundary—keeps sensitive material off third-party servers.
3. **Progressive disclosure saves context tokens**: Dumping raw transcripts into an agent's context burns tens of thousands of tokens. A well-designed MCP server exposes **search → conversation outline → windowed message slice** with strict `max_chars` budgets.

---

## Setting Up Shared Local Memory with `chatvault-mcp`

[**ChatVault**](https://chatvault.luochajie.com/en/) continuously indexes local logs and exports from **26 AI coding and chat tools** into a single local SQLite database (`vault.db`) and ships with a lightweight Rust stdio MCP server (`chatvault-mcp`).

Because `chatvault-mcp` opens `vault.db` with `SQLITE_OPEN_READ_ONLY` and `PRAGMA query_only=ON` over SQLite WAL mode, **Claude Code, Codex CLI, Cursor, Gemini CLI, and ChatVault Desktop can all run simultaneously with zero write-lock contention**.

### Option A: One-Click Setup in ChatVault Desktop (Recommended)

1. Download and launch [**ChatVault Desktop**](https://chatvault.luochajie.com/en/releases/) (macOS, Windows, or Linux — 7-day full Pro trial included, no account required).
2. Click **Scan Local Logs** to index existing sessions from Claude Code, Codex, Gemini CLI, Copilot CLI, OpenCode, and any imported ChatGPT/Claude archives.
3. Open **Settings → AI Clients (MCP)**, keep **Auto-redact API keys / tokens** toggled on, and click **Connect** next to **Claude Code**, **Codex CLI**, **Cursor**, **Antigravity**, or **Gemini CLI**.

ChatVault updates each client's config file atomically (preserving existing MCP servers and TOML comments).

### Option B: Manual MCP Configuration

If you prefer editing client configurations directly (macOS binary path shown; on Windows use `chatvault-mcp.exe`, on Linux use the bundled or PATH `chatvault-mcp` binary):

#### 1. Claude Code (`~/.claude.json` or CLI)
```bash
claude mcp add chatvault -- /Applications/ChatVault.app/Contents/MacOS/chatvault-mcp --redact-secrets
```

#### 2. OpenAI Codex CLI (`~/.codex/config.toml`)
```toml
[mcp_servers.chatvault]
command = "/Applications/ChatVault.app/Contents/MacOS/chatvault-mcp"
args = ["--redact-secrets"]
```

#### 3. Cursor (`~/.cursor/mcp.json`) & Antigravity (`~/.gemini/config/mcp_config.json`)
```json
{
  "mcpServers": {
    "chatvault": {
      "command": "/Applications/ChatVault.app/Contents/MacOS/chatvault-mcp",
      "args": ["--redact-secrets"]
    }
  }
}
```

---

## How Your Agents Use the 5 Read-Only MCP Tools

Once connected, you can ask natural questions in any coding client without manually pasting old threads:

- *"Check how we solved the SQLite write-lock contention in Codex last week."*
- *"What did another agent change in this repo earlier today?"*
- *"Find our ChatGPT thread from last month about Argon2id parameters."*

Behind the scenes, the agent chains three token-efficient calls:

1. **`vault_search`** / **`vault_list_conversations`**: Filters by keyword, `project` (auto-resolves your current repository directory or Git remote key!), `source`, and relative time (`after: "7d"`).
2. **`vault_get_conversation_outline`**: Fetches a compact table of contents for long 200-turn sessions (user prompts + reply/tool counts) before reading full text.
3. **`vault_get_conversation`**: Pulls a tight `window` around `around_message_id` in token-efficient Markdown (folding noisy tool outputs by default and respecting a hard `max_chars` budget).

---

## Try It Locally

- **Website & Pricing**: [chatvault.luochajie.com/en/](https://chatvault.luochajie.com/en/) (Free forever for archiving & search; Desktop Pro with Local MCP & E2EE sync includes a 7-day trial and is a **$9 one-time early-bird purchase**—no subscription).
- **Installers & Checksums**: [GitHub Releases (`v0.1.0`)](https://github.com/zlfyuan/en_chat_vault_release_repo/releases/latest).
