// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-gray; icon-glyph: download;

// ===== 設定 =====
// 公開 repo 專用：永遠匿名存取，不需要 token
const OWNER = "liyang1105"; // GitHub 帳號
const REPO = "scriptable"; // Repo 名稱
const BRANCH = "main";
const DIR = ""; // 腳本所在資料夾，根目錄留空，例如 "scripts"

const DEFAULT_HEADER = [
  "// Variables used by Scriptable.",
  "// These must be at the very top of the file. Do not edit.",
  "// icon-color: blue; icon-glyph: code;",
].join("\n");

const fm = getFM();
const docDir = fm.documentsDirectory();

// ===== 主流程 =====
const params = args.queryParameters || {};
const results = [];

try {
  if (params.file) {
    // 單一安裝：只接受 repo 內的檔名，無法指定外部網址
    const path = DIR ? `${DIR}/${params.file}` : params.file;
    results.push(await installScript(path));
  } else {
    // 全部更新：根目錄 .js（各 loader、Installer 本身）+ example/ 範例
    // scripts/ 內的主腳本由各 loader 自動下載，不直接安裝；
    // 但會重置各 loader 的更新檢查時間，讓下次執行立刻抓最新主腳本，
    // 不必等 loader 的 6 小時檢查間隔（舊主腳本快取保留作失敗回退）。
    const dirs = [DIR, "example"];
    for (const dir of dirs) {
      const list = JSON.parse(await gh(dir, false)).filter(
        (f) => f.type === "file" && f.name.endsWith(".js"),
      );
      for (const f of list) results.push(await installScript(f.path));
    }
  }
} catch (e) {
  results.push(`✗ ${e.message || e}`);
}

const a = new Alert();
a.title = "Installer";
a.message = results.join("\n");
a.addAction("OK");
await a.present();
Script.complete();

// ===== 函式 =====
function getFM() {
  try {
    const f = FileManager.iCloud();
    f.documentsDirectory();
    return f;
  } catch {
    return FileManager.local();
  }
}

async function gh(path, raw) {
  const p = path.split("/").filter(Boolean).map(encodeURIComponent).join("/");
  const req = new Request(
    `https://api.github.com/repos/${OWNER}/${REPO}/contents/${p}?ref=${BRANCH}`,
  );
  req.headers = {
    Accept: raw ? "application/vnd.github.raw" : "application/vnd.github+json",
    "User-Agent": "Scriptable-Installer",
  };
  req.timeoutInterval = 15;
  const text = await req.loadString();
  const code = req.response.statusCode;
  if (code !== 200) throw new Error(`GitHub HTTP ${code}（${path || "/"}）`);
  return text;
}

function getHeader(text) {
  const lines = text.split("\n");
  return lines[0].startsWith("// Variables used by Scriptable.")
    ? lines.slice(0, 3).join("\n")
    : null;
}

async function installScript(path) {
  const name = path.split("/").pop().replace(/\.js$/, "");
  try {
    let code = await gh(path, true);
    const local = fm.joinPath(docDir, `${name}.js`);
    const exists = fm.fileExists(local);

    if (exists && fm.isFileStoredIniCloud(local)) {
      await fm.downloadFileFromiCloud(local);
    }
    const old = exists ? fm.readString(local) : null;

    // 遠端沒有 header 時，保留本機原有的圖示與顏色
    if (!getHeader(code)) {
      code = `${(old && getHeader(old)) || DEFAULT_HEADER}\n${code}`;
    }

    let line;
    if (old === code) {
      line = `✅ ${name}：已是最新`;
    } else {
      fm.writeString(local, code);
      line = `${exists ? "🔄" : "📦"} ${name}：${exists ? "已更新" : "已安裝"}`;
    }

    // loader 本身沒變，主腳本也可能有新版：重置更新檢查時間，
    // 下次執行該腳本/widget 時 loader 會立刻檢查 manifest 抓最新主腳本。
    const reset = await resetUpdateCheck(code);
    if (reset) line += `\n↻ ${name}：主腳本將於下次執行時更新`;
    return line;
  } catch (e) {
    return `✗ ${name}：${e.message || e}`;
  }
}

// 從 loader 的 WRAPPER_CONFIG 取 id，重置其 auto-update state 的檢查時間。
// 只改 lastCheckAt/lastAttemptAt，current/lastGood/bad 與 settings 都保留，
// 新主腳本下載失敗時仍可退回舊版。回傳是否有重置到既有 state。
async function resetUpdateCheck(loaderCode) {
  const match = loaderCode.match(/WRAPPER_CONFIG\s*=\s*\{[^}]*"id"\s*:\s*"([A-Za-z0-9_-]+)"/);
  if (!match) return false;
  const scriptId = match[1];

  let reset = false;
  // loader 依腳本存放位置選 iCloud 或 local，兩邊都檢查
  const managers = [];
  try { managers.push(FileManager.iCloud()); } catch {}
  managers.push(FileManager.local());

  for (const manager of managers) {
    try {
      const statePath = manager.joinPath(
        manager.documentsDirectory(),
        `.scriptable-auto-update/${scriptId}/state.json`,
      );
      if (!manager.fileExists(statePath)) continue;
      if (manager.isFileStoredIniCloud(statePath)) {
        await manager.downloadFileFromiCloud(statePath);
      }
      const state = JSON.parse(manager.readString(statePath));
      if (!state || typeof state !== "object") continue;
      if (!state.lastCheckAt && !state.lastAttemptAt) continue;
      state.lastCheckAt = 0;
      state.lastAttemptAt = 0;
      manager.writeString(statePath, JSON.stringify(state, null, 2) + "\n");
      reset = true;
    } catch {
      // 單一位置失敗不擋其他腳本安裝
    }
  }
  return reset;
}
