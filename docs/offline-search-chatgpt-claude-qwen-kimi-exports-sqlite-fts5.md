# How to Bulk Export and Search ChatGPT, Claude, DeepSeek, Qwen & Kimi Chat History Offline

Your AI chat history across **ChatGPT**, **Claude**, **DeepSeek**, **Qwen (`chat.qwen.ai`)**, **Z.ai (`chat.z.ai`)**, and **Kimi (`www.kimi.com`)** represents hundreds of hours of debugging notes, architecture reviews, research syntheses, and code snippets.

Leaving that history siloed inside half a dozen web apps has two major downsides:
1. Web search inside most AI chat UIs is slow, lacks cross-platform filtering, and rarely indexes code blocks well.
2. Several major web AI platforms (**Qwen, Z.ai, Kimi, Doubao**) do not provide an official "Export All Conversations" button at all.

Here is a practical workflow to bring all of your web AI chats—alongside local CLI coding logs—into a single **100% offline SQLite FTS5 archive** on your computer and phone.

---

## Step 1: Official Bulk Exports (ChatGPT, Claude & DeepSeek)

Three platforms offer built-in full-account archive downloads:

- **ChatGPT**: Open *Settings → Data Controls → Export Data*. OpenAI emails you a `.zip` archive containing `conversations.json`.
- **Claude**: Open *Settings → Account / Privacy → Export Data*. Anthropic emails you a `.zip` containing `conversations.json`.
- **DeepSeek Web**: Open *Settings → Data → Export* to download your `.zip` / `.json` archive (both legacy `conversations.json` and v3 `manifest.json + chat_sessions/*.json` formats exist).

> **Tip**: You do not need to unzip these files. [**ChatVault**](https://chatvault.luochajie.com/en/) unwraps `.zip` and `.zstd` exports directly in memory and deduplicates every conversation by SHA-256 content hash, so re-importing next month's export only writes new or updated chats.

---

## Step 2: Exporting Web Platforms Without Official Bulk Export (Qwen, Z.ai, Kimi & Doubao)

For platforms that lack an official full-history download, **ChatVault Companion** (a free Manifest V3 extension for Chrome, Edge, Brave, and Arc) captures full threads locally inside your browser:

1. Install **ChatVault Companion** from the [Chrome Web Store](https://chromewebstore.google.com/detail/dppeaflblcjflioeaadockldjlmhnaoo). For offline or developer-mode loading, download `chatvault-extension-v0.1.0.zip` from [ChatVault Downloads](https://chatvault.luochajie.com/en/releases/#extension) (or [GitHub Releases](https://github.com/zlfyuan/en_chat_vault_release_repo/releases/latest)) and load it unpacked in `chrome://extensions` (*Developer mode → Load unpacked*).
2. Open a signed-in tab on **Qwen (`chat.qwen.ai`)**, **Z.ai (`chat.z.ai`)**, **Kimi (`www.kimi.com`)**, or **Doubao (`www.doubao.com`)**.
3. Click the **ChatVault Companion** toolbar icon:
   - Choose **Export Current Chat (ZIP)** for a single thread, or
   - Open **Batch Select / Export History** to export your entire history with incremental local watermarks (*"New & Updated Only"*), adaptive rate-limit pacing, and reasoning/citation preservation.
4. Drag the downloaded `chatvault-capture-*.zip` straight into **ChatVault Desktop**.

### Privacy & Reliability Guarantees
- **Zero `MAIN`-world hijacking**: Never monkey-patches `window.fetch` or `XMLHttpRequest`, so live SSE streaming chats are never disrupted.
- **Per-site opt-in permissions (`optional_host_permissions`)**: Never requests `<all_urls>`; session tokens are read strictly in memory to save your own local ZIP and are never sent to any external server.
- **Anti-shrink integrity gate**: If a web session fails pagination mid-export, both the extension and ChatVault's Rust store refuse to overwrite a fuller local conversation with a truncated snapshot.

---

## Step 3: Instant Offline CJK & English Search + Mobile Reading

Once dropped into [**ChatVault Desktop**](https://chatvault.luochajie.com/en/releases/) (macOS / Windows / Linux):

- **Sub-10ms Offline Search**: Powered by bundled SQLite FTS5 with BM25 ranking (conversation titles weighted 2× body) and `jieba` search-mode pre-tokenization so mixed English, Chinese, Japanese, and Korean queries match reliably.
- **Free Zero-Network Mobile Companions**: Native companion apps for **Android** ([APK available now](https://github.com/zlfyuan/en_chat_vault_release_repo/releases/latest)), **iOS**, and **HarmonyOS NEXT** share the exact same Rust core via FFI, are **100% free with zero IAP**, and **request zero `INTERNET` permission** at the OS level—syncing through your own folder (iCloud, Syncthing, Nextcloud, or local SAF) via optional Argon2id + ChaCha20-Poly1305 encrypted `.cvpack` bundles.
- **Free Forever Tier**: Importing all 26 platforms, using the Browser Companion Extension, full-text search, 3-pane reading, tags, and single Markdown export are permanently free with no sign-up.
