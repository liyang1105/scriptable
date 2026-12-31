// @scriptable-auto-update id=timetree-nearest-widget version=1.2.0
// TimeTree 最近事件主腳本，由 timetree-nearest-widget.js（loader）自動下載更新，請勿直接安裝此檔。
//
// 設定方式（二選一，URL 是你自己的鑰匙，不要分享給別人）：
// 1. 把最近事件 webhook 的完整 URL 貼到小工具的「參數」欄位（長按小工具 → 編輯小工具 → 參數）。
// 2. 或在 Scriptable App 內執行一次本腳本，依提示貼上 URL，會存進 Keychain。
// URL 可帶參數選帳號與行事曆，例如在網址後加 ?account=account1&calendar=你的行事曆名稱（不帶就是預設值）；
// calendar=all 表示該帳號全部行事曆合併判斷，每筆事件會標示所屬行事曆。
// 後端換 URL 後舊網址會回 HTTP 404：小工具會直接顯示「URL 已失效」與換新方式，
// 不會拿離線快取掩蓋；在 App 內執行時會提示貼上新 URL 並存回 Keychain（參數欄位的舊 URL 仍須自己改）。

const REFRESH_MINUTES = 20;
// calendar=all 時後端逐一查每個行事曆，實測約 8–12 秒，慢的時候更久，timeout 留 60 秒
const REQUEST_TIMEOUT_SECONDS = 60;
const KEYCHAIN_KEY = "timetree-nearest-url";
const CACHE_FILE = "timetree-nearest-cache.json";
const PREVIEW_FAMILY = "medium";

// ===== 主流程 =====
async function main(context) {
  const family = config.runsInWidget ? config.widgetFamily : PREVIEW_FAMILY;

  const resolved = resolveUrl();
  let url = resolved.url;
  if (!url && config.runsInApp) {
    url = await promptForUrl();
  }
  if (!url) {
    await present(buildMessageWidget("尚未設定", "請把最近事件 webhook URL 貼到小工具參數，或在 Scriptable 內執行本腳本設定。", family), family);
    return;
  }

  try {
    const data = await fetchNearest(url);
    saveCache(data);
    await present(buildWidget(data, family, null), family);
  } catch (e) {
    console.error("抓取最近事件失敗: " + e);
    if (isWebhookNotFound(e)) {
      // 404 是設定失效（後端換了 URL），不是離線：不要顯示快取假裝正常。
      if (config.runsInApp && resolved.source !== "parameter") {
        const newUrl = await promptForUrl(
          "目前的 webhook URL 已失效（HTTP 404），多半是後端換了網址。貼上新的完整 URL（可帶 ?account= 與 &calendar= 參數），會存進這台裝置的 Keychain。"
        );
        if (newUrl) {
          try {
            const data = await fetchNearest(newUrl);
            saveCache(data);
            await present(buildWidget(data, family, null), family);
            return;
          } catch (e2) {
            console.error("新 URL 抓取最近事件失敗: " + e2);
          }
        }
      }
      await present(buildMessageWidget(
        "URL 已失效",
        resolved.source === "parameter"
          ? "小工具參數裡的 webhook URL 已失效（HTTP 404）。請長按小工具 → 編輯小工具，把參數換成新的完整 URL（原有 ?account=／&calendar= 參數照留）。"
          : "webhook URL 已失效（HTTP 404）。請在 Scriptable App 內執行本腳本，貼上新的完整 URL 重新設定。",
        family
      ), family);
      return;
    }
    const cached = loadCache();
    if (cached) {
      await present(buildWidget(cached.data, family, "離線快取 " + timeLabel(cached.fetchedAt)), family);
    } else {
      await present(buildMessageWidget("載入失敗", String((e && e.message) || e), family), family);
    }
  }
}

function resolveUrl() {
  const param = typeof args !== "undefined" && args.widgetParameter
    ? String(args.widgetParameter).trim()
    : "";
  if (/^https?:\/\//i.test(param)) return { url: param, source: "parameter" };
  try {
    if (Keychain.contains(KEYCHAIN_KEY)) {
      const saved = String(Keychain.get(KEYCHAIN_KEY) || "").trim();
      if (/^https?:\/\//i.test(saved)) return { url: saved, source: "keychain" };
    }
  } catch (e) {
    console.error("讀取 Keychain 失敗: " + e);
  }
  return { url: null, source: null };
}

async function promptForUrl(message) {
  const alert = new Alert();
  alert.title = "TimeTree 最近事件";
  alert.message = message ||
    "貼上最近事件 webhook 的完整 URL（可帶 ?account= 與 &calendar= 參數）。URL 等同鑰匙，只會存在這台裝置的 Keychain。";
  alert.addTextField("https://…", "");
  alert.addAction("儲存");
  alert.addCancelAction("取消");
  const choice = await alert.presentAlert();
  if (choice === -1) return null;
  const value = String(alert.textFieldValue(0) || "").trim();
  if (!/^https?:\/\//i.test(value)) return null;
  try {
    Keychain.set(KEYCHAIN_KEY, value);
  } catch (e) {
    console.error("寫入 Keychain 失敗: " + e);
  }
  return value;
}

function isWebhookNotFound(e) {
  return Number(e && e.statusCode) === 404;
}

async function fetchNearest(url) {
  const req = new Request(url);
  req.method = "GET";
  req.timeoutInterval = REQUEST_TIMEOUT_SECONDS;
  let res = null;
  try {
    res = await req.loadJSON();
  } catch (e) {
    const status = req.response ? Number(req.response.statusCode || 0) : 0;
    const err = new Error(status ? "HTTP " + status : String((e && e.message) || e));
    err.statusCode = status;
    throw err;
  }
  const status = req.response ? Number(req.response.statusCode || 0) : 0;
  if (!res || res.ok !== true) {
    const message = (res && res.error && res.error.message) || ("HTTP " + (status || "未知"));
    const err = new Error(message);
    err.statusCode = status;
    throw err;
  }
  return res;
}

// ===== 離線快取 =====
function cachePath() {
  const fm = FileManager.local();
  return fm.joinPath(fm.documentsDirectory(), CACHE_FILE);
}

function saveCache(data) {
  try {
    FileManager.local().writeString(cachePath(), JSON.stringify({ fetchedAt: Date.now(), data }));
  } catch (e) {
    console.error("寫入快取失敗: " + e);
  }
}

function loadCache() {
  try {
    const fm = FileManager.local();
    const path = cachePath();
    if (!fm.fileExists(path)) return null;
    const parsed = JSON.parse(fm.readString(path));
    return parsed && parsed.data ? parsed : null;
  } catch (e) {
    return null;
  }
}

// ===== 時間格式（台北時間，API 已給 startTaipei/endTaipei 字串）=====
function taipeiToday() {
  const d = new Date(Date.now() + 8 * 3600 * 1000);
  return d.toISOString().slice(0, 10);
}

function addDays(dateStr, days) {
  const d = new Date(dateStr + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];

function dateLabel(dateStr) {
  const today = taipeiToday();
  const d = new Date(dateStr + "T00:00:00Z");
  const md = (d.getUTCMonth() + 1) + "/" + d.getUTCDate() + "（" + WEEKDAYS[d.getUTCDay()] + "）";
  if (dateStr === today) return "今天 " + md;
  if (dateStr === addDays(today, 1)) return "明天 " + md;
  if (dateStr === addDays(today, 2)) return "後天 " + md;
  return md;
}

function eventTimeLabel(event) {
  const startDate = String(event.startTaipei || "").slice(0, 10);
  const endDate = String(event.endTaipei || "").slice(0, 10);
  if (event.allDay) {
    if (endDate && endDate !== startDate) {
      return dateLabel(startDate) + " – " + dateLabel(endDate) + " · 全天";
    }
    return dateLabel(startDate) + " · 全天";
  }
  const startTime = String(event.startTaipei || "").slice(11, 16);
  const endTime = String(event.endTaipei || "").slice(11, 16);
  if (endDate && endDate !== startDate) {
    return dateLabel(startDate) + " " + startTime + " – " + dateLabel(endDate) + " " + endTime;
  }
  return dateLabel(startDate) + " " + startTime + "–" + endTime;
}

function timeLabel(ms) {
  const d = new Date(ms + 8 * 3600 * 1000);
  const pad = (n) => String(n).padStart(2, "0");
  return pad(d.getUTCHours()) + ":" + pad(d.getUTCMinutes());
}

// ===== Widget 版面 =====
// calendar=all 時標題為「全部行事曆」，每筆事件另外標示所屬行事曆；
// 單一行事曆模式標題已是該行事曆名，不重複顯示。舊版回傳/快取沒有 calendarName 時回空字串，不破版。
function isAllCalendars(data) {
  if (Array.isArray(data.calendars) && data.calendars.length > 1) return true;
  return Boolean(data.calendar && data.calendar.id == null && data.calendar.name === "全部行事曆");
}

function eventSourceLabel(data, event) {
  if (!isAllCalendars(data)) return "";
  return event && event.calendarName ? String(event.calendarName) : "";
}

function modeLabel(mode) {
  if (mode === "ongoing") return "進行中";
  if (mode === "upcoming") return "下一件";
  return "";
}

function maxEvents(family) {
  if (family === "large") return 6;
  if (family === "medium") return 3;
  if (family === "accessoryRectangular") return 2;
  return 2;
}

function buildWidget(data, family, note) {
  const events = Array.isArray(data.events) ? data.events : [];
  const calendarName = (data.calendar && data.calendar.name) || "TimeTree";

  if (family === "accessoryInline") {
    const w = new ListWidget();
    w.refreshAfterDate = new Date(Date.now() + REFRESH_MINUTES * 60 * 1000);
    w.url = "https://timetreeapp.com/";
    const inlineSource = events.length ? eventSourceLabel(data, events[0]) : "";
    w.addText(events.length
      ? modeLabel(data.mode) + "：" + events[0].title + "（" + eventTimeLabel(events[0]) + (inlineSource ? " · " + inlineSource : "") + "）"
      : calendarName + "：近期沒有事件");
    return w;
  }

  if (family === "accessoryCircular") {
    const w = new ListWidget();
    w.refreshAfterDate = new Date(Date.now() + REFRESH_MINUTES * 60 * 1000);
    w.url = "https://timetreeapp.com/";
    const t = w.addText(events.length ? modeLabel(data.mode) + "\n" + events.length + " 件" : "無事件");
    t.font = Font.systemFont(12);
    t.centerAlignText();
    t.lineLimit = 2;
    t.minimumScaleFactor = 0.5;
    return w;
  }

  const w = new ListWidget();
  w.refreshAfterDate = new Date(Date.now() + REFRESH_MINUTES * 60 * 1000);
  w.url = "https://timetreeapp.com/";
  w.backgroundColor = Color.dynamic(new Color("#ffffff"), new Color("#1c1c1e"));
  w.setPadding(12, 14, 12, 14);

  const header = w.addStack();
  header.layoutHorizontally();
  header.centerAlignContent();
  const title = header.addText(calendarName);
  title.font = Font.boldSystemFont(15);
  title.textColor = Color.dynamic(new Color("#111111"), new Color("#ffffff"));
  title.lineLimit = 1;
  header.addSpacer();
  const badge = header.addText(modeLabel(data.mode));
  badge.font = Font.semiboldSystemFont(12);
  badge.textColor = data.mode === "ongoing"
    ? new Color("#30d158")
    : Color.dynamic(new Color("#636366"), new Color("#aeaeb2"));

  w.addSpacer(6);

  if (!events.length) {
    const t = w.addText("近期沒有事件");
    t.font = Font.systemFont(14);
    t.textColor = Color.dynamic(new Color("#636366"), new Color("#aeaeb2"));
  } else {
    const shown = events.slice(0, maxEvents(family));
    shown.forEach((event, index) => {
      if (index > 0) w.addSpacer(7);
      const name = w.addText(event.title || "（無標題）");
      name.font = Font.semiboldSystemFont(family === "small" ? 14 : 15);
      name.textColor = Color.dynamic(new Color("#111111"), new Color("#ffffff"));
      name.lineLimit = family === "small" ? 2 : 1;
      name.minimumScaleFactor = 0.7;

      const source = eventSourceLabel(data, event);
      const when = w.addText(eventTimeLabel(event) + (source ? " · " + source : ""));
      when.font = Font.systemFont(12);
      when.textColor = Color.dynamic(new Color("#636366"), new Color("#aeaeb2"));
      when.lineLimit = 1;
      when.minimumScaleFactor = 0.7;

      if (event.location && family !== "accessoryRectangular") {
        const loc = w.addText(String(event.location));
        loc.font = Font.systemFont(12);
        loc.textColor = Color.dynamic(new Color("#636366"), new Color("#aeaeb2"));
        loc.lineLimit = 1;
        loc.minimumScaleFactor = 0.7;
      }
    });
    if (events.length > shown.length) {
      w.addSpacer(4);
      const more = w.addText("還有 " + (events.length - shown.length) + " 件同時段事件");
      more.font = Font.systemFont(11);
      more.textColor = Color.dynamic(new Color("#636366"), new Color("#aeaeb2"));
    }
  }

  w.addSpacer();
  const footer = w.addText(note || ("更新 " + timeLabel(Date.now())));
  footer.font = Font.systemFont(10);
  footer.textColor = Color.dynamic(new Color("#aeaeb2"), new Color("#636366"));

  return w;
}

function buildMessageWidget(titleText, message, family) {
  const w = new ListWidget();
  w.refreshAfterDate = new Date(Date.now() + REFRESH_MINUTES * 60 * 1000);
  w.backgroundColor = Color.dynamic(new Color("#ffffff"), new Color("#1c1c1e"));
  w.setPadding(12, 14, 12, 14);
  const title = w.addText(titleText);
  title.font = Font.boldSystemFont(15);
  title.textColor = Color.dynamic(new Color("#111111"), new Color("#ffffff"));
  w.addSpacer(6);
  const body = w.addText(message);
  body.font = Font.systemFont(12);
  body.textColor = Color.dynamic(new Color("#636366"), new Color("#aeaeb2"));
  body.minimumScaleFactor = 0.7;
  return w;
}

async function present(w, family) {
  if (config.runsInWidget) {
    Script.setWidget(w);
    return;
  }
  switch (family) {
    case "accessoryInline":
      await w.presentAccessoryInline();
      break;
    case "accessoryRectangular":
      await w.presentAccessoryRectangular();
      break;
    case "accessoryCircular":
      await w.presentAccessoryCircular();
      break;
    case "medium":
      await w.presentMedium();
      break;
    case "large":
      await w.presentLarge();
      break;
    default:
      await w.presentSmall();
  }
}

module.exports = { main, _test: { eventTimeLabel, dateLabel, modeLabel, isAllCalendars, eventSourceLabel, isWebhookNotFound } };
