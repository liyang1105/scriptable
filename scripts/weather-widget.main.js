// @scriptable-auto-update id=weather-widget version=1.0.2
// 天氣小工具主腳本，由 weather-widget.js（loader）自動下載更新，請勿直接安裝此檔。

// ===== 設定 =====
const WEBHOOK_URL =
  "https://n8n.liyang.dev/webhook/weather-forecast-j266AfW6eaoZOaIN";

const REFRESH_MINUTES = 15;

// App 內預覽模式
// accessoryInline      鎖定畫面頂端
// accessoryRectangular 鎖定畫面矩形
// accessoryCircular    鎖定畫面圓形
// small                桌面小工具
// medium               桌面小工具
// large                桌面小工具

const PREVIEW_FAMILY = "large";

// ===== 主流程 =====
async function main(context) {
  const family = config.runsInWidget ? config.widgetFamily : PREVIEW_FAMILY;

  // 1. 取得目前位置
  let loc;

  try {
    // Location.setAccuracyToThreeKilometers();
    loc = await Location.current();
  } catch (e) {
    console.error("無法取得定位: " + e);
    await present(buildWidget("無法定位", family), family);
    return;
  }

  // 2. 呼叫 n8n Webhook
  const url =
    `${WEBHOOK_URL}?latitude=${encodeURIComponent(loc.latitude)}` +
    `&longitude=${encodeURIComponent(loc.longitude)}`;

  const req = new Request(url);
  req.method = "GET";
  req.timeoutInterval = 10;

  try {
    const res = await req.loadJSON();
    const status = req.response ? Number(req.response.statusCode || 0) : 0;

    // 後端換 URL 時舊路徑回 404 JSON（沒有 scriptable 欄位），
    // 要顯示載入失敗與狀態碼，不要用「無資料」掩蓋設定失效。
    const result = getWidgetContent(res, family);
    if (result == null) {
      const err = new Error("回應缺少 scriptable 欄位");
      err.statusCode = status;
      throw err;
    }

    // 3. 建立並顯示小工具
    await present(buildWidget(String(result), family), family);
  } catch (e) {
    console.error("處理失敗: " + e);
    const status = Number(e && e.statusCode) ||
      (req.response ? Number(req.response.statusCode || 0) : 0);
    await present(
      buildWidget(status ? `載入失敗（HTTP ${status}）` : "載入失敗", family),
      family
    );
  }
}

// ===== 根據小工具類型選擇內容 =====
function getWidgetContent(res, family) {
  const data = res?.scriptable;
  if (!data || typeof data !== "object") return null;

  // 根據 widgetFamily 直接取得對應欄位
  return data[family] ?? data.message ?? null;
}

// ===== 依尺寸建立小工具 =====
function buildWidget(text, family) {
  const w = new ListWidget();

  w.refreshAfterDate = new Date(Date.now() + REFRESH_MINUTES * 60 * 1000);
  // 點 widget 開啟 iOS 天氣 App
  w.url = "weather://";

  // 鎖定畫面：頂端
  if (family === "accessoryInline") {
    w.addText(text);
    return w;
  }

  // 鎖定畫面：圓形
  if (family === "accessoryCircular") {
    const t = w.addText(text);

    t.font = Font.systemFont(12);
    t.centerAlignText();
    t.lineLimit = 2;
    t.minimumScaleFactor = 0.5;

    return w;
  }

  // 鎖定畫面：矩形 / 桌面小工具
  const t = w.addText(text);

  t.font = Font.systemFont(14);

  t.lineLimit = family === "accessoryRectangular" ? 4 : 0;

  t.minimumScaleFactor = 0.5;

  return w;
}

// ===== 顯示 =====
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

module.exports = { main, _test: { getWidgetContent } };
