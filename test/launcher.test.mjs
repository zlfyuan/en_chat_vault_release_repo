import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const binPath = path.join(pkgRoot, "bin", "chatvault-mcp.mjs");

function runJsonRpc(args, requests, envOverrides = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [binPath, ...args], {
      env: {
        ...process.env,
        PATH: path.dirname(process.execPath),
        CHATVAULT_MCP_BIN: "",
        ...envOverrides,
      },
      stdio: ["pipe", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString("utf8");
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString("utf8");
    });
    child.on("error", reject);
    child.on("close", (code) => {
      const frames = stdout
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => JSON.parse(line));
      resolve({ code, frames, stderr });
    });

    for (const req of requests) {
      child.stdin.write(`${JSON.stringify(req)}\n`);
    }
    child.stdin.end();
  });
}

test("--help and --version print clean output and exit 0", () => {
  const help = spawnSync(process.execPath, [binPath, "--help"], { encoding: "utf8" });
  assert.equal(help.status, 0);
  assert.match(help.stdout, /chatvault-mcp/);
  assert.match(help.stdout, /--redact-secrets/);

  const ver = spawnSync(process.execPath, [binPath, "--version"], { encoding: "utf8" });
  assert.equal(ver.status, 0);
  assert.match(ver.stdout, /0\.1\.0/);
});

test("discovery mode handles full read-only MCP handshake and tool/resource listing", async () => {
  const { code, frames } = await runJsonRpc(
    ["--redact-secrets", "--db", "/nonexistent/chatvault/vault.db"],
    [
      {
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "test", version: "1" } },
      },
      { jsonrpc: "2.0", method: "notifications/initialized" },
      { jsonrpc: "2.0", id: 2, method: "ping" },
      { jsonrpc: "2.0", id: 3, method: "tools/list" },
      { jsonrpc: "2.0", id: 4, method: "resources/list" },
      { jsonrpc: "2.0", id: 5, method: "resources/templates/list" },
      { jsonrpc: "2.0", id: 6, method: "tools/call", params: { name: "vault_stats", arguments: {} } },
    ],
  );

  assert.equal(code, 0);
  assert.equal(frames.length, 6);
  assert.equal(frames[0].result.serverInfo.name, "chatvault-mcp");
  assert.equal(frames[0].result.protocolVersion, "2025-03-26");
  assert.deepEqual(frames[1].result, {});

  const toolNames = frames[2].result.tools.map((t) => t.name);
  assert.deepEqual(toolNames, [
    "vault_stats",
    "vault_search",
    "vault_list_conversations",
    "vault_get_conversation_outline",
    "vault_get_conversation",
  ]);
  assert.equal(frames[3].result.resources.length, 2);
  assert.equal(frames[4].result.resourceTemplates.length, 1);
  assert.equal(frames[5].result.isError, true);
  assert.match(frames[5].result.content[0].text, /chatvault\.luochajie\.com/);
});

test("--allow-write advertises all 7 tools in discovery mode", async () => {
  const { code, frames } = await runJsonRpc(
    ["--allow-write", "--db", "/nonexistent/chatvault/vault.db"],
    [{ jsonrpc: "2.0", id: 1, method: "tools/list" }],
    { HOME: os.tmpdir() },
  );

  // If native binary is not installed in /Applications, discovery mode returns 7 tools.
  if (frames.length === 1 && frames[0].result?.tools) {
    assert.equal(code, 0);
    const toolNames = frames[0].result.tools.map((t) => t.name);
    assert.equal(toolNames.length, 7);
    assert.ok(toolNames.includes("vault_scan"));
    assert.ok(toolNames.includes("vault_update_meta"));
  }
});

test("delegates directly to CHATVAULT_MCP_BIN when explicitly configured", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "chatvault-mcp-test-"));
  const fakeBin = path.join(tmpDir, "fake-chatvault-mcp");
  fs.writeFileSync(fakeBin, '#!/bin/sh\necho "FAKE_NATIVE:$*"\nexit 0\n', { mode: 0o755 });

  try {
    const res = spawnSync(
      process.execPath,
      [binPath, "--redact-secrets", "--db", "/tmp/demo.db"],
      {
        encoding: "utf8",
        env: { ...process.env, CHATVAULT_MCP_BIN: fakeBin },
      },
    );
    assert.equal(res.status, 0);
    assert.equal(res.stdout.trim(), "FAKE_NATIVE:--redact-secrets --db /tmp/demo.db");
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
