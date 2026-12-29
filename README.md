# ChatVault — Official Releases & Issue Tracker

**Every conversation while you code, kept on your own device.**

🌐 **Website**: [English](https://chatvault.luochajie.com/en/) · [简体中文](https://chatvault.luochajie.com/) · [日本語](https://chatvault.luochajie.com/ja/) · [한국어](https://chatvault.luochajie.com/ko/)  
📦 **Latest Downloads**: [GitHub Releases](https://github.com/zlfyuan/en_chat_vault_release_repo/releases/latest) · [Downloads Page](https://chatvault.luochajie.com/en/releases/)

> This repository hosts official binary releases, `SHA256SUMS.txt` checksums, `chatvault-mcp` setup documentation, and public bug reports / feature requests for **ChatVault**.

---

## Why ChatVault?

- **26 AI Coding & Chat Platforms Indexed Locally**: Auto-scans and deduplicates sessions from Claude Code, OpenAI Codex CLI, Gemini CLI, GitHub Copilot CLI, OpenCode, Antigravity, ChatGPT, Claude, DeepSeek, Qwen, Z.ai, Kimi, Doubao, and more into a single bundled **SQLite + FTS5** vault.
- **1-Click Local MCP Long-Term Memory (`chatvault-mcp`)**: Give Claude Code, Codex CLI, Cursor, Antigravity, and Gemini CLI shared offline memory across tools. Opens `vault.db` concurrently in read-only mode (`SQLITE_OPEN_READ_ONLY`) with zero write-lock contention and built-in `--redact-secrets` output masking.
- **True Local-First Privacy**: No sign-up, no cloud chat servers, zero analytics/telemetry SDKs. Mobile companion apps (**iOS**, **Android**, **HarmonyOS NEXT**) request **zero `INTERNET` permission** at the OS manifest level and sync via optional end-to-end encrypted `.cvpack` (`CVENC1`, Argon2id + ChaCha20-Poly1305) folders.
- **Pay Once on Desktop, Free Everywhere Else**: Searching, reading, 26-platform importing, single Markdown export, the Browser Companion Extension, and all mobile apps are permanently **$0**. Desktop Pro (Local MCP, full-vault E2EE auto-sync, batch export, cost estimates) includes a **7-day full free trial** and is a **$9 one-time early-bird purchase** (up to 3 personal computers across macOS / Windows / Linux, no subscription).

---

## Local MCP Setup (`chatvault-mcp`)

The `chatvault-mcp` binary ships bundled inside ChatVault Desktop (`Settings → AI Clients (MCP)` offers 1-click setup for Claude Code, Codex CLI, Cursor, Antigravity, and Gemini CLI).

Manual stdio configuration example:

```bash
# Claude Code
claude mcp add chatvault -- /Applications/ChatVault.app/Contents/MacOS/chatvault-mcp --redact-secrets
```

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

### Exposed Read-Only MCP Tools
- `vault_stats` — Archive overview across platforms and projects
- `vault_search` — Sub-15ms CJK & English FTS5 search with project/date filters
- `vault_list_conversations` — Filter recent threads by source, tag, or project
- `vault_get_conversation_outline` — Progressive-disclosure prompt outline for long sessions
- `vault_get_conversation` — Windowed message retrieval with `max_chars` budget control

---

## Verifying Downloads

Every release includes `SHA256SUMS.txt`. Verify your installer before running:

```bash
shasum -a 256 -c SHA256SUMS.txt --ignore-missing
```

## Feedback & Support

- Open an [Issue](https://github.com/zlfyuan/en_chat_vault_release_repo/issues) for bug reports, platform adapter requests, or MCP suggestions.
- Email: `support@luochajie.com`
