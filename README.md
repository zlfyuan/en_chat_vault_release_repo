# ChatVault — Official Releases, MCP Server & Guides
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-zlfyuan-en-chat-vault-release-repo-f18fff25/badge.svg)](https://www.tensorblock.co/mcp/servers/github-zlfyuan-en-chat-vault-release-repo-f18fff25)


**Every conversation while you code, kept on your own device.**

🌐 **Website**: [English](https://chatvault.luochajie.com/en/) · [简体中文](https://chatvault.luochajie.com/) · [日本語](https://chatvault.luochajie.com/ja/) · [한국어](https://chatvault.luochajie.com/ko/)  
📦 **Latest Downloads**: [GitHub Releases](https://github.com/zlfyuan/en_chat_vault_release_repo/releases/latest) · [Downloads Page](https://chatvault.luochajie.com/en/releases/)

> This repository hosts official binary releases, `SHA256SUMS.txt` checksums, Homebrew Cask metadata, `chatvault-mcp` setup documentation, engineering guides, and public bug reports / feature requests for **ChatVault**.

---

## Quick Install (macOS Homebrew)

```bash
brew install --cask zlfyuan/tap/chatvault
```

*(Installs `ChatVault.app` into `/Applications` and links `chatvault-mcp` into your `PATH`. Windows `.exe`/`.msi`, Linux `.AppImage`/`.deb`/`.rpm`, and Android `.apk` are available under [Releases](https://github.com/zlfyuan/en_chat_vault_release_repo/releases/latest). Install the Chromium Browser Companion from the [Chrome Web Store](https://chromewebstore.google.com/detail/dppeaflblcjflioeaadockldjlmhnaoo); an offline `.zip` remains in Releases for Edge and unpacked loading.)*

---

## Why ChatVault?

- **26 AI Coding & Chat Platforms Indexed Locally**: Auto-scans and deduplicates sessions from Claude Code, OpenAI Codex CLI, Gemini CLI, GitHub Copilot CLI, OpenCode, Antigravity, ChatGPT, Claude, DeepSeek, Qwen, Z.ai, Kimi, Doubao, and more into a single bundled **SQLite + FTS5** vault.
- **1-Click Local MCP Long-Term Memory (`chatvault-mcp`)**: Give Claude Code, Codex CLI, Cursor, Antigravity, and Gemini CLI shared offline memory across tools. Opens `vault.db` concurrently in read-only mode (`SQLITE_OPEN_READ_ONLY`) with zero write-lock contention and built-in `--redact-secrets` output masking.
- **True Local-First Privacy**: No sign-up, no cloud chat servers, zero analytics/telemetry SDKs. Mobile companion apps (**iOS**, **Android**, **HarmonyOS NEXT**) request **zero `INTERNET` permission** at the OS manifest level and sync via optional end-to-end encrypted `.cvpack` (`CVENC1`, Argon2id + ChaCha20-Poly1305) folders.
- **Pay Once on Desktop, Free Everywhere Else**: Searching, reading, 26-platform importing, single Markdown export, the Browser Companion Extension, and all mobile apps are permanently **$0**. Desktop Pro (Local MCP, full-vault E2EE auto-sync, batch export, cost estimates) includes a **7-day full free trial** and is a **$9 one-time early-bird purchase** (up to 3 personal computers across macOS / Windows / Linux, no subscription).

---

## Local MCP Setup (`chatvault-mcp`)

You can connect via `npx -y chatvault-mcp` (MIT launcher wrapper, Official MCP Registry ID: `io.github.zlfyuan/chatvault`), or point directly to the native binary bundled inside ChatVault Desktop (`Settings → AI Clients (MCP)` offers 1-click setup for Claude Code, Codex CLI, Cursor, Antigravity, and Gemini CLI).

```bash
# Claude Code (via npx launcher — auto-locates native ChatVault binary)
claude mcp add chatvault -- npx -y chatvault-mcp --redact-secrets
```

```json
{
  "mcpServers": {
    "chatvault": {
      "command": "npx",
      "args": ["-y", "chatvault-mcp", "--redact-secrets"]
    }
  }
}
```

### Exposed MCP Tools & Resources
**5 Read-Only Tools (default, concurrent read-only SQLite access):**
- `vault_stats` — Archive overview across platforms and projects
- `vault_search` — Sub-15ms CJK & English FTS5 search with project/date filters
- `vault_list_conversations` — Filter recent threads by source, tag, or project
- `vault_get_conversation_outline` — Progressive-disclosure prompt outline for long sessions
- `vault_get_conversation` — Windowed message retrieval with `max_chars` budget control

**2 Opt-In Write Tools (only exposed with `--allow-write`):**
- `vault_scan` — Trigger incremental local CLI log import
- `vault_update_meta` — Update custom title, summary, tags, and pinned state

**3 MCP Resources:** `chatvault://stats`, `chatvault://conversations/recent`, `chatvault://conversation/{id}`.

### License Scope
The `chatvault-mcp` Node.js launcher (`bin/chatvault-mcp.mjs`), registry manifest (`server.json`), Homebrew Cask formula, and guides in this repository are **MIT-licensed** (see [`LICENSE`](./LICENSE)). Prebuilt ChatVault desktop, mobile, browser extension, and native Rust engine binaries distributed in GitHub Releases are proprietary software (free desktop core + optional one-time Desktop Pro license).

### Official MCP Registry & npm
- **Official MCP Registry**: `io.github.zlfyuan/chatvault`
- **npm**: [`chatvault-mcp`](https://www.npmjs.com/package/chatvault-mcp) (`npx -y chatvault-mcp --redact-secrets`)

---

## Guides & Workflows

- [Where Does Claude Code Store Conversation History? (`~/.claude/projects` JSONL Guide)](./docs/where-claude-code-stores-chat-history.md)
- [How to Share Long-Term Memory Between Claude Code, Codex CLI, and Cursor Locally via MCP](./docs/share-memory-between-claude-code-codex-and-cursor-mcp.md)
- [How to Bulk Export and Search ChatGPT, Claude, DeepSeek, Qwen & Kimi Chat History Offline](./docs/offline-search-chatgpt-claude-qwen-kimi-exports-sqlite-fts5.md)

---

## Verifying Downloads

Every release includes `SHA256SUMS.txt`. Verify your installer before running:

```bash
shasum -a 256 -c SHA256SUMS.txt --ignore-missing
```

## Feedback & Support

- Open an [Issue](https://github.com/zlfyuan/en_chat_vault_release_repo/issues) for bug reports, platform adapter requests, or MCP suggestions.
- Email: `support@luochajie.com`
