#!/usr/bin/env node
/**
 * ChatVault MCP launcher (`npx -y chatvault-mcp`).
 *
 * - Locates the native Rust `chatvault-mcp` binary bundled with ChatVault Desktop
 *   (or installed via Homebrew / GitHub Releases / CHATVAULT_MCP_BIN) and spawns
 *   it directly over stdio with all CLI arguments forwarded.
 * - If ChatVault is not installed yet (or vault.db has not been initialized yet),
 *   serves a spec-compliant read-only MCP JSON-RPC 2.0 discovery interface so MCP
 *   clients and inspectors can negotiate capabilities, inspect tools/resources,
 *   and receive clear local installation instructions on tool invocation.
 *
 * License: MIT (this launcher wrapper only; ChatVault Desktop and the native
 * Rust `chatvault-mcp` binary are distributed separately as proprietary software).
 */

import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

const PKG_VERSION = "0.1.0";
const WEBSITE_URL = "https://chatvault.luochajie.com/en/";
const RELEASES_URL = "https://github.com/zlfyuan/en_chat_vault_release_repo/releases/latest";
const HOMEBREW_CMD = "brew install --cask zlfyuan/tap/chatvault";
const SUPPORTED_PROTOCOLS = new Set(["2024-11-05", "2025-03-26", "2025-06-18"]);
const DEFAULT_PROTOCOL = "2025-03-26";

const argv = process.argv.slice(2);

if (argv.includes("--help") || argv.includes("-h")) {
  process.stdout.write(
    [
      `chatvault-mcp ${PKG_VERSION} — ChatVault local stdio MCP server launcher`,
      "",
      "Usage:",
      "  npx -y chatvault-mcp [OPTIONS]",
      "",
      "Options:",
      "  --db <PATH>          SQLite vault.db path (defaults to CHATVAULT_DB or desktop path)",
      "  --redact-secrets     Redact common API keys and tokens from tool/resource outputs",
      "  --allow-write        Enable write tools (vault_scan, vault_update_meta). Off by default.",
      "  --max-chars <N>      Default max_chars budget for vault_get_conversation (cap 80000)",
      "  -V, --version        Print version",
      "  -h, --help           Print help",
      "",
      "Environment:",
      "  CHATVAULT_DB         Default path to vault.db",
      "  CHATVAULT_MCP_BIN    Explicit path to native chatvault-mcp binary",
      "",
      `Install ChatVault Desktop: ${HOMEBREW_CMD} (macOS) or ${RELEASES_URL}`,
      `Website: ${WEBSITE_URL}`,
      "",
    ].join("\n"),
  );
  process.exit(0);
}

if (argv.includes("--version") || argv.includes("-V")) {
  process.stdout.write(`chatvault-mcp ${PKG_VERSION}\n`);
  process.exit(0);
}

function parseFlags(args) {
  let db = null;
  let allowWrite = false;
  let redactSecrets = false;

  for (let i = 0; i < args.length; i += 1) {
    const token = args[i];
    if (token === "--allow-write") {
      allowWrite = true;
    } else if (token === "--redact-secrets") {
      redactSecrets = true;
    } else if (token === "--db" && i + 1 < args.length) {
      db = args[i + 1];
      i += 1;
    } else if (token.startsWith("--db=")) {
      db = token.slice("--db=".length);
    }
  }

  return { db, allowWrite, redactSecrets };
}

function defaultDbPath() {
  const home = os.homedir();
  if (process.platform === "darwin") {
    return path.join(home, "Library", "Application Support", "chatvault", "vault.db");
  }
  if (process.platform === "win32") {
    const localAppData = process.env.LOCALAPPDATA || path.join(home, "AppData", "Local");
    return path.join(localAppData, "chatvault", "vault.db");
  }
  const xdgDataHome = process.env.XDG_DATA_HOME || path.join(home, ".local", "share");
  return path.join(xdgDataHome, "chatvault", "vault.db");
}

function resolveDbPath(cliDb) {
  if (cliDb && cliDb.trim()) return path.resolve(cliDb.trim());
  const fromEnv = (process.env.CHATVAULT_DB || "").trim();
  if (fromEnv) return path.resolve(fromEnv);
  return defaultDbPath();
}

function safeRealpath(target) {
  try {
    return fs.realpathSync(target);
  } catch {
    return null;
  }
}

function isRunnableNativeBinary(candidate, selfRealpath) {
  if (!candidate) return false;
  const real = safeRealpath(candidate);
  if (!real) return false;
  if (selfRealpath && real === selfRealpath) return false;

  // Avoid recursing into JS/npm shims on PATH.
  const lower = real.toLowerCase();
  if (
    lower.endsWith(".mjs") ||
    lower.endsWith(".js") ||
    lower.endsWith(".cjs") ||
    lower.endsWith(".cmd") ||
    lower.endsWith(".ps1")
  ) {
    return false;
  }

  try {
    const stat = fs.statSync(real);
    if (!stat.isFile()) return false;
    if (process.platform !== "win32") {
      fs.accessSync(real, fs.constants.X_OK);
    }
    return true;
  } catch {
    return false;
  }
}

function discoverNativeBinary() {
  const selfRealpath = safeRealpath(fileURLToPath(import.meta.url));
  const explicit = (process.env.CHATVAULT_MCP_BIN || "").trim();
  if (explicit) {
    if (fs.existsSync(explicit)) {
      return { binary: explicit, explicit: true };
    }
    return { binary: null, explicit: true, missingExplicit: explicit };
  }

  const home = os.homedir();
  const isWin = process.platform === "win32";
  const binName = isWin ? "chatvault-mcp.exe" : "chatvault-mcp";
  const candidates = [];

  if (process.platform === "darwin") {
    candidates.push(
      "/Applications/ChatVault.app/Contents/MacOS/chatvault-mcp",
      path.join(home, "Applications", "ChatVault.app", "Contents", "MacOS", "chatvault-mcp"),
      "/opt/homebrew/bin/chatvault-mcp",
      "/usr/local/bin/chatvault-mcp",
    );
  } else if (isWin) {
    const localAppData = process.env.LOCALAPPDATA || path.join(home, "AppData", "Local");
    const programFiles = process.env.ProgramFiles || "C:\\Program Files";
    const programFilesX86 = process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)";
    candidates.push(
      path.join(localAppData, "ChatVault", "chatvault-mcp.exe"),
      path.join(programFiles, "ChatVault", "chatvault-mcp.exe"),
      path.join(programFilesX86, "ChatVault", "chatvault-mcp.exe"),
    );
  } else {
    candidates.push(
      "/usr/bin/chatvault-mcp",
      "/usr/local/bin/chatvault-mcp",
      path.join(home, ".local", "bin", "chatvault-mcp"),
    );
  }

  candidates.push(path.join(home, ".cargo", "bin", binName));

  const pathEntries = (process.env.PATH || "").split(path.delimiter).filter(Boolean);
  for (const dir of pathEntries) {
    candidates.push(path.join(dir, binName));
  }

  const seen = new Set();
  for (const candidate of candidates) {
    if (seen.has(candidate)) continue;
    seen.add(candidate);
    if (isRunnableNativeBinary(candidate, selfRealpath)) {
      return { binary: candidate, explicit: false };
    }
  }

  return { binary: null, explicit: false };
}

function listTools(allowWrite) {
  const tools = [
    {
      name: "vault_stats",
      description:
        "Counts, platforms, projects and tags in the user's local AI chat archive. Use when they ask how much history is saved or which projects are archived. Not required before a normal search.",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
    },
    {
      name: "vault_search",
      description:
        "Search the user's past AI chats when they ask what was discussed or decided before (上次、之前、历史记录、聊天记录), across ChatGPT, Claude, Codex, Cursor, Grok, Antigravity and other agents. Chinese and English. Do not wait for them to name ChatVault. Returns conversation_id and message_id; read the hit with vault_get_conversation around_message_id.",
      inputSchema: {
        type: "object",
        properties: {
          query: { type: "string", description: "Search query (Chinese or English)" },
          source: {
            type: "string",
            description: "Optional platform filter, e.g. claude_code, codex, chatgpt",
          },
          project: {
            type: "string",
            description:
              "Project filter: project_key (git:... or dir:...), local directory path (e.g. current cwd), or project name",
          },
          tag: { type: "string", description: "Optional tag filter" },
          device_name: { type: "string", description: "Optional device name filter" },
          after: {
            type: "string",
            description: "Lower time bound: YYYY-MM-DD, RFC3339, epoch ms, or relative like 7d",
          },
          before: {
            type: "string",
            description: "Upper time bound: YYYY-MM-DD, RFC3339, epoch ms, or relative like 7d",
          },
          include_archived: {
            type: "boolean",
            description: "Include archived conversations (default false)",
          },
          limit: {
            type: "integer",
            minimum: 1,
            maximum: 50,
            description: "Max hits (default 15, cap 50)",
          },
          offset: {
            type: "integer",
            minimum: 0,
            description: "Pagination offset (default 0)",
          },
        },
        required: ["query"],
        additionalProperties: false,
      },
    },
    {
      name: "vault_list_conversations",
      description:
        "List the user's recent or filtered AI chat sessions when they ask what another agent just did/changed, for recent conversations, or a project's history without a keyword (刚才、最近、别的 agent 改了什么、某项目历史), across ChatGPT, Claude, Codex, Cursor, Grok, Antigravity and other agents. Do not wait for them to name ChatVault. Filter by project, platform, tag, device, pin state and time range.",
      inputSchema: {
        type: "object",
        properties: {
          source: { type: "string", description: "Optional platform filter" },
          project: {
            type: "string",
            description: "Project key, local directory path, or project name",
          },
          tag: { type: "string", description: "Optional tag filter" },
          device_name: { type: "string", description: "Optional device name filter" },
          pinned_only: {
            type: "boolean",
            description: "Only pinned conversations (default false)",
          },
          include_archived: {
            type: "boolean",
            description: "Include archived conversations (default false)",
          },
          sort_by: {
            type: "string",
            enum: ["updated_desc", "created_desc", "messages_desc"],
            description: "Sort order (default updated_desc)",
          },
          after: {
            type: "string",
            description:
              "Conversation updated_at lower bound: YYYY-MM-DD, RFC3339, epoch ms, or 7d",
          },
          before: { type: "string", description: "Conversation updated_at upper bound" },
          limit: {
            type: "integer",
            minimum: 1,
            maximum: 100,
            description: "Max conversations (default 20, cap 100)",
          },
          offset: {
            type: "integer",
            minimum: 0,
            description: "Pagination offset (default 0)",
          },
        },
        additionalProperties: false,
      },
    },
    {
      name: "vault_get_conversation_outline",
      description:
        "Token-light outline of a (possibly very long) conversation: metadata plus an ordered list of real user prompts with assistant reply counts and tool call stats. Use it to choose which turns to read in detail.",
      inputSchema: {
        type: "object",
        properties: {
          id: { type: "string", description: "Conversation UUID" },
        },
        required: ["id"],
        additionalProperties: false,
      },
    },
    {
      name: "vault_get_conversation",
      description:
        "Read a conversation window with a strict character budget. Use around_message_id + window to read around a search hit, or offset/limit to page. Tool outputs and thinking are folded/omitted by default. Markdown is ~40% more token-efficient than JSON.",
      inputSchema: {
        type: "object",
        properties: {
          id: { type: "string", description: "Conversation UUID" },
          around_message_id: {
            type: "string",
            description: "Center the window on this message id (e.g. from vault_search)",
          },
          window: {
            type: "integer",
            minimum: 0,
            maximum: 100,
            description: "Visible messages before/after the anchor (default 6)",
          },
          offset: {
            type: "integer",
            minimum: 0,
            description: "Start offset in visible messages when not using around_message_id",
          },
          limit: {
            type: "integer",
            minimum: 1,
            maximum: 200,
            description: "Max visible messages (default 30)",
          },
          include_tools: {
            type: "boolean",
            description:
              "Include full tool call/result blocks, each truncated to 2000 chars (default false: folded summary)",
          },
          include_thinking: {
            type: "boolean",
            description: "Include thinking blocks (default false)",
          },
          max_chars: {
            type: "integer",
            minimum: 1,
            maximum: 80000,
            description: "Hard output character budget (default 24000, cap 80000)",
          },
          format: {
            type: "string",
            enum: ["markdown", "json"],
            description: "Output format (default markdown)",
          },
        },
        required: ["id"],
        additionalProperties: false,
      },
    },
  ];

  if (allowWrite) {
    tools.push(
      {
        name: "vault_scan",
        description:
          "Trigger an incremental scan of local AI CLI logs and import new/updated conversations into the vault. Only available with --allow-write.",
        inputSchema: {
          type: "object",
          properties: {},
          additionalProperties: false,
        },
      },
      {
        name: "vault_update_meta",
        description:
          "Update user metadata on a conversation: custom title, summary note, tags (full replace or append), and pinned state. Only available with --allow-write.",
        inputSchema: {
          type: "object",
          properties: {
            id: { type: "string", description: "Conversation UUID" },
            custom_title: {
              type: ["string", "null"],
              description: "New custom title; null or empty clears it",
            },
            summary: {
              type: ["string", "null"],
              description: "New summary note; null or empty clears it",
            },
            tags: {
              type: "array",
              items: { type: "string" },
              description: "Full replacement tag list",
            },
            add_tags: {
              type: "array",
              items: { type: "string" },
              description: "Tags to append to the existing list",
            },
            pinned: { type: "boolean", description: "Pin or unpin the conversation" },
          },
          required: ["id"],
          additionalProperties: false,
        },
      },
    );
  }

  return tools;
}

function listResources() {
  return [
    {
      uri: "chatvault://stats",
      name: "vault-stats",
      description: "Knowledge base overview JSON (same payload as vault_stats)",
      mimeType: "application/json",
    },
    {
      uri: "chatvault://conversations/recent",
      name: "recent-conversations",
      description: "20 most recently updated conversation summaries",
      mimeType: "application/json",
    },
  ];
}

function listResourceTemplates() {
  return [
    {
      uriTemplate: "chatvault://conversation/{id}",
      name: "conversation",
      description:
        "Clean read-only Markdown view of a conversation (tools folded, max 24000 chars by default)",
      mimeType: "text/markdown",
    },
  ];
}

function buildSetupHint({ binary, missingExplicit, dbPath }) {
  if (missingExplicit) {
    return [
      `CHATVAULT_MCP_BIN points to a missing path: ${missingExplicit}`,
      "Verify CHATVAULT_MCP_BIN or unset it so chatvault-mcp can auto-discover the ChatVault Desktop binary.",
    ].join("\n");
  }
  if (binary) {
    return [
      `Found native chatvault-mcp at ${binary}, but no local vault database exists yet at: ${dbPath}`,
      "Launch ChatVault Desktop once to scan your local AI chats and create vault.db, or pass --db <PATH> / CHATVAULT_DB.",
      `Download & docs: ${WEBSITE_URL}`,
    ].join("\n");
  }
  return [
    "ChatVault Desktop (which ships the native Rust SQLite FTS5 `chatvault-mcp` engine) is not installed on this machine yet.",
    `• macOS (Homebrew): ${HOMEBREW_CMD}`,
    `• macOS / Windows / Linux installers: ${RELEASES_URL}`,
    `• Website & setup guide: ${WEBSITE_URL}`,
    "Once ChatVault Desktop is installed and opened once to initialize vault.db, restart your MCP client or set CHATVAULT_MCP_BIN.",
  ].join("\n");
}

function runDiscoveryServer({ allowWrite, setupHint }) {
  process.stderr.write(`chatvault-mcp (launcher ${PKG_VERSION}): ${setupHint.split("\n")[0]}\n`);

  const writeFrame = (payload) => {
    process.stdout.write(`${JSON.stringify(payload)}\n`);
  };

  const rl = readline.createInterface({
    input: process.stdin,
    crlfDelay: Infinity,
  });

  rl.on("line", (rawLine) => {
    const line = rawLine.trim();
    if (!line) return;

    let msg;
    try {
      msg = JSON.parse(line);
    } catch {
      writeFrame({
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: "Parse error" },
      });
      return;
    }

    const { id, method, params } = msg;
    // Notifications have no id and expect no response.
    if (id === undefined || id === null) {
      return;
    }

    if (method === "initialize") {
      const requested = params?.protocolVersion;
      const protocolVersion =
        typeof requested === "string" && SUPPORTED_PROTOCOLS.has(requested)
          ? requested
          : DEFAULT_PROTOCOL;
      writeFrame({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion,
          capabilities: {
            tools: {},
            resources: {},
          },
          serverInfo: {
            name: "chatvault-mcp",
            version: PKG_VERSION,
          },
        },
      });
      return;
    }

    if (method === "ping") {
      writeFrame({ jsonrpc: "2.0", id, result: {} });
      return;
    }

    if (method === "tools/list") {
      writeFrame({
        jsonrpc: "2.0",
        id,
        result: { tools: listTools(allowWrite) },
      });
      return;
    }

    if (method === "tools/call") {
      const toolName = params?.name;
      const known = listTools(allowWrite).some((t) => t.name === toolName);
      if (!known) {
        writeFrame({
          jsonrpc: "2.0",
          id,
          error: { code: -32602, message: `Unknown or disabled tool: ${String(toolName)}` },
        });
        return;
      }
      writeFrame({
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: setupHint }],
          isError: true,
        },
      });
      return;
    }

    if (method === "resources/list") {
      writeFrame({
        jsonrpc: "2.0",
        id,
        result: { resources: listResources() },
      });
      return;
    }

    if (method === "resources/templates/list") {
      writeFrame({
        jsonrpc: "2.0",
        id,
        result: { resourceTemplates: listResourceTemplates() },
      });
      return;
    }

    if (method === "resources/read") {
      writeFrame({
        jsonrpc: "2.0",
        id,
        error: { code: -32000, message: setupHint },
      });
      return;
    }

    writeFrame({
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Method not found: ${String(method)}` },
    });
  });
}

function main() {
  const flags = parseFlags(argv);
  const dbPath = resolveDbPath(flags.db);
  const discovery = discoverNativeBinary();

  const shouldDelegate =
    Boolean(discovery.binary) &&
    (discovery.explicit || flags.allowWrite || fs.existsSync(dbPath));

  if (shouldDelegate) {
    const child = spawn(discovery.binary, argv, {
      stdio: "inherit",
      env: process.env,
    });

    const forwardSignal = (signal) => {
      if (!child.killed) {
        child.kill(signal);
      }
    };
    process.on("SIGINT", () => forwardSignal("SIGINT"));
    process.on("SIGTERM", () => forwardSignal("SIGTERM"));

    child.on("error", (err) => {
      process.stderr.write(`chatvault-mcp: failed to spawn ${discovery.binary}: ${err.message}\n`);
      process.exit(1);
    });
    child.on("exit", (code, signal) => {
      if (signal) {
        process.kill(process.pid, signal);
      } else {
        process.exit(code ?? 0);
      }
    });
    return;
  }

  runDiscoveryServer({
    allowWrite: flags.allowWrite,
    setupHint: buildSetupHint({
      binary: discovery.binary,
      missingExplicit: discovery.missingExplicit,
      dbPath,
    }),
  });
}

main();
