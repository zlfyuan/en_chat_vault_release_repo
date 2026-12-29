# Where Does Claude Code Store Conversation History? (`~/.claude/projects` JSONL Guide)

If you use **Claude Code** across multiple repositories, you have probably hit a moment where you remember solving a tricky architectural issue or bug a week ago—but cannot remember which branch, worktree, or session it happened in.

Unlike cloud web chats, Claude Code persists full session transcripts **locally on your machine** as newline-delimited JSON (`.jsonl`) files. Here is where those files live, how they are structured, and how to search or share them with other coding agents without grepping raw JSON blobs.

---

## 1. File Locations by Operating System

Claude Code groups session transcripts by your **working directory path** inside `~/.claude/projects/`:

| OS | Default Session Directory |
|---|---|
| **macOS** | `~/.claude/projects/<encoded-project-path>/<session-uuid>.jsonl` |
| **Linux** | `~/.claude/projects/<encoded-project-path>/<session-uuid>.jsonl` |
| **Windows** | `%USERPROFILE%\.claude\projects\<encoded-project-path>\<session-uuid>.jsonl` |

### How Project Folder Names Are Encoded

Claude Code flattens absolute directory paths by replacing path separators (`/`, `\`, `:`) with dashes (`-`). For example:

```text
Working directory:  /Users/alex/work/payments-api
Claude log folder:  ~/.claude/projects/-Users-alex-work-payments-api/
```

If you rename or move a project directory—or work across multiple `git worktree` checkouts—Claude Code creates a **separate** folder under `~/.claude/projects/` for each path, scattering a single repository's history across multiple directories.

---

## 2. Inside a Claude Code `.jsonl` Transcript

Each `<session-uuid>.jsonl` file appends one JSON object per event. Common fields and quirks include:

- **`type: "user"` / `type: "assistant"`**: Message turns containing `uuid`, `parentUuid` (for branched retries), `timestamp`, `cwd`, `gitBranch`, and a `message` payload (`role`, `model`, `usage`, and `content` blocks).
- **Structured `content` blocks**: Assistant turns interleave `{ "type": "thinking" }`, `{ "type": "text" }`, and `{ "type": "tool_use" }`. Tool outputs come back inside subsequent `"user"` records as `{ "type": "tool_result" }` blocks.
- **Injected context wrappers**: Raw user records frequently contain large `<system-reminder>`, `CLAUDE.md`, or IDE metadata payloads wrapped around your actual prompt.
- **File size bloat**: Because full file reads, compiler logs, and diffs are embedded inside `tool_result` blocks, a single multi-hour coding session easily grows to **20–80 MB**.

---

## 3. Quick Terminal One-Liners (`rg` + `jq`)

For a fast one-off lookup in the terminal:

```bash
# List the 10 most recently modified Claude Code sessions across all projects
ls -lt ~/.claude/projects/*/*.jsonl | head -n 10

# Extract only human/assistant text blocks from a session (skipping huge tool_result blobs)
jq -r '
  select(.type == "user" or .type == "assistant")
  | "\(.type | ascii_upcase) [\(.timestamp // "")]: " + (
      if (.message.content | type) == "string" then .message.content
      else ([.message.content[]? | select(.type == "text") | .text] | join("\n"))
      end
    )
' ~/.claude/projects/-Users-alex-work-payments-api/<session-uuid>.jsonl | less
```

### Why Raw `grep` Breaks Down Over Time

1. **Tool output floods results**: Searching for a function or error string hits thousands of lines of `cat` / `git diff` tool outputs rather than the discussion where you actually solved the bug.
2. **Split across tools**: Half your context lives in `~/.claude/projects`, while the rest sits in OpenAI Codex (`~/.codex/sessions`), Gemini CLI, Copilot CLI, or web ChatGPT / Claude exports.
3. **Other agents cannot recall it**: Cursor or Codex CLI cannot cleanly query raw 50 MB `.jsonl` files without blowing up their context window.

---

## 4. Indexing & Recalling Claude Code History Locally with ChatVault

[**ChatVault**](https://chatvault.luochajie.com/en/) is a native Rust + bundled SQLite FTS5 desktop archive built specifically for this workflow:

1. **Automatic Local Watching & Noise Stripping**: Watches `~/.claude/projects` alongside 25 other AI coding & chat tools (Codex, Gemini CLI, Copilot CLI, OpenCode, Antigravity, ChatGPT, Claude, DeepSeek, Qwen, and more). It automatically strips `<system-reminder>` wrappers, resolves `git worktree` paths into a unified project view, and excludes noisy raw tool dumps from the FTS5 index so BM25 search hits actual engineering reasoning in **< 10 ms**.
2. **Readable 3-Pane UI & Spend Analytics**: Folds thinking traces, tool calls, and code blocks cleanly, and calculates local token usage across models.
3. **1-Click Local MCP Memory (`chatvault-mcp`)**: Connects read-only (`SQLITE_OPEN_READ_ONLY`) to Claude Code, Codex CLI, and Cursor so any agent can search and pull token-budgeted outlines of past sessions offline—with `--redact-secrets` masking API keys automatically.

- **Free forever** for 26-platform scanning, offline FTS5 search, 3-pane reading, and single Markdown export (no account, zero telemetry).
- **[Download ChatVault for macOS, Windows & Linux →](https://chatvault.luochajie.com/en/releases/)** (or via [GitHub Releases](https://github.com/zlfyuan/en_chat_vault_release_repo/releases/latest)).
