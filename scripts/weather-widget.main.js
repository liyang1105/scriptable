// @scriptable-auto-update id=weather-widget version=1.0.0
// 天氣小工具主腳本，由 weather-widget.js（loader）自動下載更新，請勿直接安裝此檔。

// ===== 設定 =====
const WEBHOOK_URL =
  "https://n8n.liyang.dev/webhook/5a37431d-9efa-4ae1-a46b-9de4092405c8";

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

    // 3. 根據小工具類型選擇內容
    const result = getWidgetContent(res, family);

    // 4. 建立並顯示小工具
    await present(buildWidget(String(result), family), family);
  } catch (e) {
    console.error("處理失敗: " + e);
    await present(buildWidget("載入失敗", family), family);
  }
}

// ===== 根據小工具類型選擇內容 =====
function getWidgetContent(res, family) {
  const data = res?.scriptable ?? {};

  // 根據 widgetFamily 直接取得對應欄位
  return data[family] ?? data.message ?? "無資料";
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

module.exports = { main };
