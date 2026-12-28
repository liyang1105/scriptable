// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: green; icon-glyph: calendar;

/*
 * TimeTree 最近事件 loader. Install this file once; do not edit it to change
 * settings. The main script is downloaded beside this loader's cache and
 * this loader is never overwritten by an update.
 *
 * Based on linusmimietz/Scriptable-Auto-Update (MIT). See NOTICE.md in the
 * public package for attribution and the safety changes made here.
 */
const WRAPPER_CONFIG = {
  "id": "timetree-nearest-widget",
  "displayName": "TimeTree 最近事件",
  "manifestUrl": "https://raw.githubusercontent.com/liyang1105/scriptable/main/manifest/stable.json",
  "allowedOrigins": [
    "https://raw.githubusercontent.com"
  ],
  "checkIntervalMs": 21600000,
  "requestTimeoutSeconds": 15
};

/*
 * Scriptable Auto Update wrapper core.
 *
 * Based on the community project "Scriptable Auto Update" by
 * linusmimietz: https://github.com/linusmimietz/Scriptable-Auto-Update
 * Licensed under the MIT License. See NOTICE.md.
 *
 * Safety changes from the original single-file wrapper:
 * - The installed loader never overwrites itself.
 * - A stable manifest selects the release; the loader does not blindly
 *   follow every commit.
 * - Candidates are downloaded beside the current version and validated
 *   before promotion.
 * - The previous working version is retained for automatic rollback.
 * - A failed candidate identity is not retried until the manifest points
 *   to different content.
 * - User settings live outside the version cache.
 */
const ScriptableAutoUpdate = (() => {
  "use strict";

  const DEFAULT_CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;
  const SAFE_SEGMENT = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

  function assertSafeSegment(value, label) {
    if (typeof value !== "string" || !SAFE_SEGMENT.test(value)) {
      throw new Error(label + " contains unsupported characters: " + value);
    }
    return value;
  }

  function originOf(url) {
    const match = /^(https:\/\/[^/]+)(?:\/|$)/i.exec(String(url || ""));
    return match ? match[1].toLowerCase() : null;
  }

  function assertAllowedUrl(url, allowedOrigins, label) {
    const origin = originOf(url);
    if (!origin) throw new Error(label + " must be an https URL");
    if (Array.isArray(allowedOrigins) && allowedOrigins.length > 0) {
      const allowed = allowedOrigins.map((item) => String(item).toLowerCase());
      if (!allowed.includes(origin)) {
        throw new Error(label + " origin is not allowed: " + origin);
      }
    }
    return url;
  }

  function identityFor(entry) {
    const identity = entry.sha256 || entry.contentId || entry.url || "";
    return entry.version + ":" + identity;
  }

  function shortIdentity(entry) {
    const raw = String(entry.sha256 || entry.contentId || entry.url || entry.version);
    let hash = 0x811c9dc5;
    for (let i = 0; i < raw.length; i++) {
      hash ^= raw.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    return hash.toString(16).padStart(8, "0");
  }

  function validateManifest(manifest, scriptId, allowedOrigins) {
    if (!manifest || typeof manifest !== "object") {
      throw new Error("Stable manifest is not an object");
    }
    if (manifest.schemaVersion !== 1) {
      throw new Error("Unsupported stable manifest schemaVersion");
    }
    const entry =
      (manifest.scripts && manifest.scripts[scriptId]) || manifest.script || null;
    if (!entry || typeof entry !== "object") {
      throw new Error("Stable manifest has no entry for " + scriptId);
    }
    if (entry.id && entry.id !== scriptId) {
      throw new Error("Stable manifest entry id does not match " + scriptId);
    }
    assertSafeSegment(entry.version, "Manifest version");
    assertAllowedUrl(entry.url, allowedOrigins, "Candidate URL");
    if (
      entry.byteLength !== undefined &&
      (!Number.isInteger(entry.byteLength) || entry.byteLength <= 0)
    ) {
      throw new Error("Manifest byteLength must be a positive integer");
    }
    if (entry.sha256 !== undefined && !/^[a-f0-9]{64}$/i.test(entry.sha256)) {
      throw new Error("Manifest sha256 must be 64 hex characters");
    }
    return entry;
  }

  function validateCandidateCode(code, scriptId, version, byteLength) {
    if (typeof code !== "string" || code.trim().length === 0) {
      throw new Error("Candidate download is empty");
    }
    if (byteLength !== undefined) {
      // Scriptable strings are Unicode; this is a corruption/size guard for
      // the ASCII/UTF-8 release files produced by the maintainer tooling.
      // The manifest identity, not this length, is the update identity.
      const actual = unescape(encodeURIComponent(code)).length;
      if (actual !== byteLength) {
        throw new Error(
          "Candidate byte length mismatch: expected " +
            byteLength +
            ", got " +
            actual
        );
      }
    }
    const head = code.split(/\r?\n/).slice(0, 30).join("\n");
    const marker = /\/\/\s*@scriptable-auto-update\s+id=([^\s]+)\s+version=([^\s]+)/.exec(
      head
    );
    if (!marker) throw new Error("Candidate is missing its version marker");
    if (marker[1] !== scriptId || marker[2] !== version) {
      throw new Error(
        "Candidate version marker mismatch: " + marker[1] + "@" + marker[2]
      );
    }
  }

  function createRunner(config, env) {
    if (!config || !env || !env.fm || !env.importModule || !env.Request) {
      throw new Error("Wrapper config and environment are required");
    }
    const scriptId = assertSafeSegment(config.id, "Script id");
    const displayName = config.displayName || scriptId;
    const allowedOrigins = config.allowedOrigins || [];
    assertAllowedUrl(config.manifestUrl, allowedOrigins, "Manifest URL");

    const fm = env.fm;
    const runtime = env.config || {};
    const args = env.args || {};
    const now = env.now || (() => Date.now());
    const checkIntervalMs =
      config.checkIntervalMs || DEFAULT_CHECK_INTERVAL_MS;

    const documents = fm.documentsDirectory();
    const rootDir = fm.joinPath(documents, ".scriptable-auto-update");
    const scriptDir = fm.joinPath(rootDir, scriptId);
    const versionsDir = fm.joinPath(scriptDir, "versions");
    const statePath = fm.joinPath(scriptDir, "state.json");
    const settingsDir = fm.joinPath(rootDir, "settings");
    const settingsPath = fm.joinPath(settingsDir, scriptId + ".json");

    function ensureDirectory(path) {
      if (fm.fileExists(path) && !fm.isDirectory(path)) fm.remove(path);
      if (!fm.fileExists(path)) fm.createDirectory(path, true);
    }

    function readJson(path, fallback) {
      try {
        if (!fm.fileExists(path)) return fallback;
        const parsed = JSON.parse(fm.readString(path));
        return parsed && typeof parsed === "object" ? parsed : fallback;
      } catch (_) {
        return fallback;
      }
    }

    function writeJson(path, value) {
      const parent = path.slice(0, path.lastIndexOf("/"));
      if (parent) ensureDirectory(parent);
      fm.writeString(path, JSON.stringify(value, null, 2) + "\n");
    }

    function loadState() {
      const state = readJson(statePath, {});
      return {
        current: state.current || null,
        lastGood: state.lastGood || null,
        bad: state.bad || {},
        lastCheckAt: state.lastCheckAt || 0,
        lastAttemptAt: state.lastAttemptAt || 0,
      };
    }

    function saveState(state) {
      ensureDirectory(scriptDir);
      writeJson(statePath, state);
    }

    function loadSettings() {
      return readJson(settingsPath, {});
    }

    function saveSettings(settings) {
      ensureDirectory(settingsDir);
      writeJson(settingsPath, settings || {});
    }

    async function fetchText(url, label) {
      assertAllowedUrl(url, allowedOrigins, label);
      const request = new env.Request(url);
      request.timeoutInterval = config.requestTimeoutSeconds || 15;
      if (request.headers) {
        request.headers["Cache-Control"] = "no-cache";
      }
      const body = await request.loadString();
      const status =
        request.response && Number(request.response.statusCode || 0);
      if (status < 200 || status >= 300) {
        throw new Error(label + " failed with HTTP " + (status || "unknown"));
      }
      if (typeof body !== "string" || body.trim().length === 0) {
        throw new Error(label + " returned an empty body");
      }
      return body;
    }

    function candidateRecord(entry) {
      const identity = identityFor(entry);
      const folder =
        assertSafeSegment(entry.version, "Manifest version") +
        "-" +
        shortIdentity(entry);
      return {
        id: scriptId,
        version: entry.version,
        identity,
        path: fm.joinPath(fm.joinPath(versionsDir, folder), "main.js"),
      };
    }

    function sameRecord(a, b) {
      return Boolean(a && b && a.identity === b.identity && a.path === b.path);
    }

    async function importAndRun(record, contextExtra) {
      if (!record || !fm.fileExists(record.path)) {
        throw new Error("Cached version is missing: " + (record && record.version));
      }
      const imported = env.importModule(record.path);
      if (!imported || typeof imported.main !== "function") {
        throw new Error("Version " + record.version + " does not export main()");
      }
      const settings = loadSettings();
      await imported.main(
        Object.assign(
          {
            scriptId,
            displayName,
            version: record.version,
            settings,
            saveSettings,
            settingsPath,
            isWidget: Boolean(runtime.runsInWidget),
            isApp: Boolean(runtime.runsInApp),
          },
          contextExtra || {}
        )
      );
      return record;
    }

    async function runFallback(state, reason) {
      const candidates = [];
      if (state.current) candidates.push(state.current);
      if (state.lastGood && !sameRecord(state.current, state.lastGood)) {
        candidates.push(state.lastGood);
      }
      let lastError = reason;
      for (const record of candidates) {
        try {
          await importAndRun(record, { rolledBack: true, updateError: reason });
          return {
            status: "rolled-back",
            version: record.version,
            error: reason ? String(reason.message || reason) : null,
          };
        } catch (error) {
          lastError = error;
        }
      }
      throw lastError || new Error("No cached version is available");
    }

    function pruneVersions(state) {
      // Keep current, last-good, and at most the recorded bad candidates.
      // This skeleton deliberately does not delete unknown user files.
      if (!fm.fileExists(versionsDir)) return;
      const keep = new Set(
        [state.current, state.lastGood]
          .filter(Boolean)
          .map((record) => record.path.split("/").slice(-2, -1)[0])
      );
      for (const name of fm.listContents(versionsDir)) {
        const path = fm.joinPath(versionsDir, name);
        if (fm.isDirectory(path) && !keep.has(name)) {
          // Bad candidates are removed after their identity is recorded;
          // the state entry prevents downloading the same content again.
          fm.remove(path);
        }
      }
    }

    async function checkAndRun(state, force) {
      const attemptedAt = now();
      state.lastAttemptAt = attemptedAt;
      let manifest;
      try {
        const text = await fetchText(config.manifestUrl, "Stable manifest");
        manifest = JSON.parse(text);
      } catch (error) {
        saveState(state);
        return runFallback(state, error);
      }

      let entry;
      try {
        entry = validateManifest(manifest, scriptId, allowedOrigins);
      } catch (error) {
        saveState(state);
        return runFallback(state, error);
      }

      state.lastCheckAt = attemptedAt;
      const candidate = candidateRecord(entry);

      if (sameRecord(state.current, candidate)) {
        saveState(state);
        try {
          await importAndRun(state.current, { updateChecked: true });
          return { status: "current", version: state.current.version };
        } catch (error) {
          // A previously promoted version failing later is usually a
          // transient service/config problem, so do not blacklist it.
          if (state.lastGood && !sameRecord(state.current, state.lastGood)) {
            await importAndRun(state.lastGood, {
              rolledBack: true,
              updateError: error,
            });
            return {
              status: "rolled-back",
              version: state.lastGood.version,
              error: String(error.message || error),
            };
          }
          throw error;
        }
      }

      if (state.bad[candidate.identity] && !force) {
        saveState(state);
        return runFallback(
          state,
          new Error(
            "Version " +
              candidate.version +
              " previously failed and is waiting for corrected content"
          )
        );
      }
      if (force) delete state.bad[candidate.identity];

      // Author rollback: stable manifest points at the retained last-good.
      if (sameRecord(state.lastGood, candidate)) {
        await importAndRun(candidate, { updateChecked: true });
        state.current = candidate;
        saveState(state);
        pruneVersions(state);
        return { status: "rolled-back-by-manifest", version: candidate.version };
      }

      try {
        const code = await fetchText(entry.url, "Candidate download");
        validateCandidateCode(code, scriptId, entry.version, entry.byteLength);
        ensureDirectory(candidate.path.slice(0, candidate.path.lastIndexOf("/")));
        fm.writeString(candidate.path, code);

        await importAndRun(candidate, {
          updateChecked: true,
          isCandidate: true,
        });

        const previous = state.current;
        state.current = candidate;
        if (previous && !sameRecord(previous, candidate)) {
          state.lastGood = previous;
        }
        delete state.bad[candidate.identity];
        saveState(state);
        pruneVersions(state);
        return { status: "updated", version: candidate.version };
      } catch (error) {
        state.bad[candidate.identity] = {
          version: candidate.version,
          failedAt: new Date(now()).toISOString(),
          reason: String(error.message || error),
        };
        saveState(state);
        pruneVersions(state);
        return runFallback(state, error);
      }
    }

    async function presentError(error) {
      const message = String((error && error.message) || error);
      if (runtime.runsInWidget) {
        if (env.ListWidget && env.Script && env.Script.setWidget) {
          const widget = new env.ListWidget();
          widget.addText(displayName + " 暫時無法執行");
          widget.addText("請在 Scriptable 內執行一次修復");
          env.Script.setWidget(widget);
        }
        return;
      }
      if (runtime.runsInApp && env.Alert) {
        const alert = new env.Alert();
        alert.title = displayName + " 暫時無法執行";
        alert.message =
          message +
          "\n\n可稍後重試，或用 action=force-update 強制更新、action=clear-cache 清除快取。設定不會被清除。";
        alert.addAction("好");
        await alert.presentAlert();
      }
    }

    async function presentNotice(title, message) {
      if (!runtime.runsInApp || !env.Alert) return;
      const alert = new env.Alert();
      alert.title = title;
      alert.message = message;
      alert.addAction("好");
      await alert.presentAlert();
    }

    function clearCache() {
      if (fm.fileExists(scriptDir)) fm.remove(scriptDir);
      ensureDirectory(versionsDir);
      // Settings are intentionally outside scriptDir and are preserved.
    }

    async function run() {
      ensureDirectory(versionsDir);
      ensureDirectory(settingsDir);
      let state = loadState();
      const query = args.queryParameters || {};
      let action = query.action || null;

      try {
        if (action === "menu" && runtime.runsInApp && env.Alert) {
          const alert = new env.Alert();
          alert.title = displayName;
          alert.message = "選擇維護動作";
          alert.addAction("正常執行");
          alert.addAction("強制更新");
          alert.addAction("清除快取並重新下載");
          alert.addCancelAction("取消");
          const choice = await alert.presentAlert();
          if (choice === -1) return { status: "cancelled" };
          action =
            choice === 1
              ? "force-update"
              : choice === 2
                ? "clear-cache"
                : null;
        }

        if (action === "clear-cache") {
          clearCache();
          state = loadState();
          const result = await checkAndRun(state, true);
          await presentNotice(displayName, "快取已清除，設定已保留。");
          return Object.assign({ cacheCleared: true }, result);
        }

        const force = action === "force-update";
        const due =
          force ||
          !state.current ||
          now() - Math.max(state.lastCheckAt || 0, state.lastAttemptAt || 0) >=
            checkIntervalMs;

        if (!due) {
          try {
            await importAndRun(state.current, { updateChecked: false });
            return { status: "cached", version: state.current.version };
          } catch (error) {
            if (state.lastGood && !sameRecord(state.current, state.lastGood)) {
              await importAndRun(state.lastGood, {
                rolledBack: true,
                updateError: error,
              });
              return {
                status: "rolled-back",
                version: state.lastGood.version,
                error: String(error.message || error),
              };
            }
            throw error;
          }
        }

        return await checkAndRun(state, force);
      } catch (error) {
        await presentError(error);
        return {
          status: "failed",
          error: String((error && error.message) || error),
        };
      }
    }

    return {
      run,
      clearCache,
      paths: { rootDir, scriptDir, versionsDir, statePath, settingsPath },
    };
  }

  return { createRunner, validateManifest, validateCandidateCode, identityFor };
})();

if (typeof module !== "undefined" && module.exports) {
  module.exports = ScriptableAutoUpdate;
}

const localFileManager = FileManager.local();
const wrapperFileManager = localFileManager.isFileStoredIniCloud(module.filename)
  ? FileManager.iCloud()
  : localFileManager;

const wrapperRunner = ScriptableAutoUpdate.createRunner(WRAPPER_CONFIG, {
  fm: wrapperFileManager,
  importModule,
  Request,
  config,
  args,
  Script,
  ListWidget,
  Alert,
});

await wrapperRunner.run();
Script.complete();
