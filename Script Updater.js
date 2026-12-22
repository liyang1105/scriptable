// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-gray; icon-glyph: download;

// ===== 設定 =====
// 公開 repo 不需要 token；Keychain 有 github_token 時才會帶上（私人 repo 用）
const OWNER = "liyang1105"; // GitHub 帳號
const REPO = "scriptable"; // Repo 名稱
const BRANCH = "main";
const DIR = ""; // 腳本所在資料夾，根目錄留空，例如 "scripts"
const TOKEN = Keychain.contains("github_token")
  ? Keychain.get("github_token")
  : null;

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
    // 全部更新：根目錄 .js（天氣 loader、Updater 本身）+ example/ 範例
    // scripts/ 內的主腳本由各 loader 自動下載，不直接安裝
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
    ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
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

    if (old === code) return `✅ ${name}：已是最新`;
    fm.writeString(local, code);
    return `${exists ? "🔄" : "📦"} ${name}：${exists ? "已更新" : "已安裝"}`;
  } catch (e) {
    return `✗ ${name}：${e.message || e}`;
  }
}
