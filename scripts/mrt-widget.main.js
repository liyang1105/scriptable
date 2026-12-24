// @scriptable-auto-update id=mrt-widget version=1.1.0
// 捷運地圖主腳本，由 mrt-widget.js（loader）自動下載更新，請勿直接安裝此檔。

// 捷運地圖 — Scriptable 中型 widget
// 每次 widget 刷新時以 Location.current() 直接取得手機座標，
// 程式內計算最近的台北捷運站，顯示該站前後各延伸 10 站，路線以倒 U（∩）形填滿 widget。
// 站點資料（公開資料）：路線順序與座標整理自公開站表
// (github.com/3cmFatHome/taipei-metro-stations 的 taipei.csv，
//  環狀線與廣慈/奉天宮座標補自 OpenStreetMap)，共 119 站。
// 不含任何 token 或私人資訊。

const LINES = [{"name": "文湖線", "color": "#C48C31", "stations": [["動物園", 24.998197, 121.579338], ["木柵", 24.998241, 121.573145], ["萬芳社區", 24.998585, 121.568102], ["萬芳醫院", 24.999386, 121.558152], ["辛亥", 25.005475, 121.557107], ["麟光", 25.018535, 121.558791], ["六張犁", 25.023777, 121.553115], ["科技大樓", 25.026125, 121.543437], ["大安", 25.032943, 121.543551], ["忠孝復興", 25.041629, 121.543767], ["南京復興", 25.052319, 121.544011], ["中山國中", 25.060849, 121.544227], ["松山機場", 25.063, 121.551996], ["大直", 25.079477, 121.546895], ["劍南路", 25.084853, 121.555592], ["西湖", 25.082133, 121.567213], ["港墘", 25.080028, 121.575081], ["文德", 25.078532, 121.584761], ["內湖", 25.083661, 121.594408], ["大湖公園", 25.083845, 121.602141], ["葫洲", 25.072701, 121.607158], ["東湖", 25.067147, 121.611445], ["南港軟體園區", 25.059905, 121.615953], ["南港展覽館", 25.055288, 121.6175]]}, {"name": "淡水信義線", "color": "#E3002C", "stations": [["廣慈/奉天宮", 25.037566, 121.58249], ["象山", 25.03283, 121.569576], ["台北101/世貿", 25.033102, 121.563292], ["信義安和", 25.033326, 121.553526], ["大安", 25.032943, 121.543551], ["大安森林公園", 25.033396, 121.534882], ["東門", 25.033847, 121.528739], ["中正紀念堂", 25.032729, 121.51827], ["台大醫院", 25.041256, 121.51604], ["台北車站", 25.046255, 121.517532], ["中山", 25.052685, 121.520392], ["雙連", 25.057805, 121.520627], ["民權西路", 25.062905, 121.51932], ["圓山", 25.071353, 121.520118], ["劍潭", 25.084873, 121.525078], ["士林", 25.093535, 121.52623], ["芝山", 25.10306, 121.522514], ["明德", 25.109721, 121.518848], ["石牌", 25.114523, 121.515559], ["唭哩岸", 25.120872, 121.506252], ["奇岩", 25.125491, 121.501132], ["北投", 25.131841, 121.498633], ["復興崗", 25.137474, 121.485444], ["忠義", 25.130969, 121.47341], ["關渡", 25.125633, 121.467102], ["竹圍", 25.13694, 121.459479], ["紅樹林", 25.154042, 121.458872], ["淡水", 25.167818, 121.445561]]}, {"name": "新北投支線", "color": "#E3002C", "stations": [["北投", 25.131841, 121.498633], ["新北投", 25.136933, 121.50253]]}, {"name": "松山新店線", "color": "#008659", "stations": [["新店", 24.957855, 121.537584], ["新店區公所", 24.967393, 121.54131], ["七張", 24.975169, 121.542942], ["大坪林", 24.982899, 121.541352], ["景美", 24.992128, 121.540604], ["萬隆", 25.001853, 121.539051], ["公館", 25.014908, 121.534216], ["台電大樓", 25.020725, 121.528168], ["古亭", 25.026357, 121.522873], ["中正紀念堂", 25.032729, 121.51827], ["小南門", 25.035547, 121.510857], ["西門", 25.04209, 121.508303], ["北門", 25.049554, 121.510184], ["中山", 25.052685, 121.520392], ["松江南京", 25.052015, 121.533075], ["南京復興", 25.052319, 121.544011], ["台北小巨蛋", 25.051836, 121.55153], ["南京三民", 25.051652, 121.564708], ["松山", 25.049283, 121.578012]]}, {"name": "小碧潭支線", "color": "#008659", "stations": [["七張", 24.975169, 121.542942], ["小碧潭", 24.971907, 121.530339]]}, {"name": "中和新蘆線·迴龍", "color": "#F8B61C", "stations": [["南勢角", 24.990045, 121.509237], ["景安", 24.993905, 121.505113], ["永安市場", 25.002876, 121.511231], ["頂溪", 25.013821, 121.515485], ["古亭", 25.026357, 121.522873], ["東門", 25.033847, 121.528739], ["忠孝新生", 25.042356, 121.532905], ["松江南京", 25.052015, 121.533075], ["行天宮", 25.059718, 121.533185], ["中山國小", 25.062694, 121.526419], ["民權西路", 25.062905, 121.51932], ["大橋頭", 25.063256, 121.51272], ["台北橋", 25.063274, 121.500762], ["菜寮", 25.060274, 121.492156], ["三重", 25.055791, 121.484725], ["先嗇宮", 25.046493, 121.471916], ["頭前庄", 25.039705, 121.461746], ["新莊", 25.036125, 121.452468], ["輔大", 25.032718, 121.43547], ["丹鳳", 25.028867, 121.422708], ["迴龍", 25.021862, 121.41127]]}, {"name": "中和新蘆線·蘆洲", "color": "#F8B61C", "stations": [["南勢角", 24.990045, 121.509237], ["景安", 24.993905, 121.505113], ["永安市場", 25.002876, 121.511231], ["頂溪", 25.013821, 121.515485], ["古亭", 25.026357, 121.522873], ["東門", 25.033847, 121.528739], ["忠孝新生", 25.042356, 121.532905], ["松江南京", 25.052015, 121.533075], ["行天宮", 25.059718, 121.533185], ["中山國小", 25.062694, 121.526419], ["民權西路", 25.062905, 121.51932], ["大橋頭", 25.063256, 121.51272], ["三重國小", 25.070319, 121.496904], ["三和國中", 25.076859, 121.486347], ["徐匯中學", 25.080728, 121.479673], ["三民高中", 25.085456, 121.473389], ["蘆洲", 25.091554, 121.464471]]}, {"name": "板南線", "color": "#0070BD", "stations": [["頂埔", 24.96012, 121.4205], ["永寧", 24.966726, 121.436072], ["土城", 24.973094, 121.444362], ["海山", 24.985339, 121.448786], ["亞東醫院", 24.998037, 121.452514], ["府中", 25.008619, 121.459409], ["板橋", 25.013618, 121.462302], ["新埔", 25.023738, 121.468361], ["江子翠", 25.03001, 121.47239], ["龍山寺", 25.03528, 121.499826], ["西門", 25.04209, 121.508303], ["台北車站", 25.046255, 121.517532], ["善導寺", 25.044823, 121.523208], ["忠孝新生", 25.042356, 121.532905], ["忠孝復興", 25.041629, 121.543767], ["忠孝敦化", 25.041478, 121.551098], ["國父紀念館", 25.041349, 121.557802], ["市政府", 25.041171, 121.565228], ["永春", 25.040859, 121.576293], ["後山埤", 25.045055, 121.582522], ["昆陽", 25.050461, 121.593268], ["南港", 25.052116, 121.606686], ["南港展覽館", 25.055288, 121.6175]]}, {"name": "環狀線", "color": "#FFD800", "stations": [["大坪林", 24.982899, 121.541352], ["十四張", 24.984276, 121.527709], ["秀朗橋", 24.990495, 121.525046], ["景平", 24.991923, 121.516275], ["景安", 24.993905, 121.505113], ["中和", 25.002105, 121.495094], ["橋和", 25.004285, 121.49045], ["中原", 25.008093, 121.484524], ["板新", 25.014465, 121.472467], ["板橋", 25.013618, 121.462302], ["新埔民生", 25.026084, 121.466678], ["頭前庄", 25.039705, 121.461746], ["幸福", 25.049864, 121.46002], ["新北產業園區", 25.061096, 121.460023]]}];

// ---------- 純邏輯（可單元測試） ----------
function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad, dLon = (lon2 - lon1) * rad;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

// 最近的實體站（轉乘站只算一次），回傳 {name, distance}
function nearestStation(lat, lon) {
  let best = null;
  const seen = new Set();
  for (const line of LINES) {
    for (const [name, sLat, sLon] of line.stations) {
      if (seen.has(name)) continue;
      seen.add(name);
      const d = haversine(lat, lon, sLat, sLon);
      if (!best || d < best.distance) best = { name, distance: d };
    }
  }
  return best;
}

// 該站所屬每條線的 ±10 站視窗；端點不足就到端點為止，不越界。
// 回傳 [{line, color, stations:[{name, offset}]}]，offset 0 = 最近站。
function windowsFor(stationName) {
  const out = [];
  for (const line of LINES) {
    const i = line.stations.findIndex(s => s[0] === stationName);
    if (i < 0) continue;
    const from = Math.max(0, i - 10), to = Math.min(line.stations.length - 1, i + 10);
    const stations = [];
    for (let j = from; j <= to; j++)
      stations.push({ name: line.stations[j][0], offset: j - i });
    out.push({ line: line.name, color: line.color, stations });
  }
  return out;
}

function formatDistance(m) {
  return m < 1000 ? Math.round(m) + " 公尺" : (m / 1000).toFixed(1) + " 公里";
}

// ---------- 繪圖（中型 widget 約 329×155pt，以 2x 繪製 658×310） ----------
// 倒 U（∩）排版，填滿整個 widget：
// - 單線：頂部橫排 offset -6..+6（13 站，間距 43.2px），兩側直行
//   offset ±7..±10（每側 4 站，間距 55px），最近站在頂部中央高亮，
//   ∩ 內側中央顯示站名、路線名與距離。站名水平排列、頂部上下交錯，
//   字級 20px（長站名自動縮小至裝得下），標籤互不重疊。
// - 轉乘站兩條線：左右各一條 ∩（每半 329px 寬，頂部 9 站、兩側各
//   6 站），字級 15px，路線名直式置於 ∩ 內側中央。
// - 端點不足 10 站就到端點為止，缺站位置留空，版面固定不跳動。
function estTextWidth(text, fontSize) {
  let w = 0;
  for (const ch of text)
    w += fontSize * (/[\u4e00-\u9fff]/.test(ch) ? 1 : ch === "/" ? 0.4 : 0.55);
  return w;
}

function fitFont(text, base, maxWidth, minFont) {
  let fs = base;
  while (fs > minFont && estTextWidth(text, fs) > maxWidth) fs -= 0.5;
  return fs;
}

// 計算一條線在 box 內的 ∩ 座標與標籤矩形（純函式，可單元測試）。
// box: {x, y, w, h, topCount, font, minFont, legInset, topY, legBottom}
function layoutWindow(win, box) {
  const halfTop = (box.topCount - 1) / 2;
  const cx = box.x + box.w / 2;
  const step = (box.w - box.legInset * 2) / (box.topCount - 1);
  const maxLeg = 10 - halfTop;
  const legStep = (box.legBottom - box.topY) / maxLeg;
  const points = [], labels = [];
  for (const st of win.stations) {
    const o = st.offset;
    let px, py, label;
    if (Math.abs(o) <= halfTop) {
      px = cx + o * step; py = box.y + box.topY;
      const w = step * 2 - 6;
      const fs = fitFont(st.name, box.font, w, box.topMinFont);
      const above = (o + halfTop) % 2 === 1;
      label = { name: st.name, offset: o, font: fs, align: "center",
        rect: { x: px - w / 2, y: above ? py - box.font - 13 : py + 12, w, h: box.font } };
    } else {
      const side = o < 0 ? -1 : 1, k = Math.abs(o) - halfTop;
      px = side < 0 ? box.x + box.legInset : box.x + box.w - box.legInset;
      py = box.y + box.topY + k * legStep;
      const w = box.legLabelW;
      const fs = fitFont(st.name, box.font, w, box.minFont);
      label = { name: st.name, offset: o, font: fs, align: side < 0 ? "left" : "right",
        rect: { x: side < 0 ? px + 14 : px - 14 - w, y: py - box.font / 2, w, h: box.font } };
    }
    points.push({ name: st.name, offset: o, x: px, y: py });
    labels.push(label);
  }
  return { points, labels };
}

function drawWindow(ctx, win, box, fg, sub) {
  const { points, labels } = layoutWindow(win, box);
  const lw = box.font > 18 ? 7 : 6;
  // 路線（軸向線段，∩ 路徑）
  ctx.setFillColor(new Color(win.color));
  for (let i = 0; i + 1 < points.length; i++) {
    const a = points[i], b = points[i + 1];
    ctx.fillRect(new Rect(Math.min(a.x, b.x) - lw / 2, Math.min(a.y, b.y) - lw / 2,
      Math.abs(b.x - a.x) + lw, Math.abs(b.y - a.y) + lw));
  }
  // 圓點（最近站放大 + 白邊）
  for (const pt of points) {
    const here = pt.offset === 0, r = here ? box.font * 0.62 : box.font * 0.38;
    if (here) { ctx.setFillColor(fg); ctx.fillEllipse(new Rect(pt.x - r - 3, pt.y - r - 3, (r + 3) * 2, (r + 3) * 2)); }
    ctx.setFillColor(new Color(win.color));
    ctx.fillEllipse(new Rect(pt.x - r, pt.y - r, r * 2, r * 2));
  }
  // 站名
  for (const lb of labels) {
    if (lb.align === "left") ctx.setTextAlignedLeft();
    else if (lb.align === "right") ctx.setTextAlignedRight();
    else ctx.setTextAlignedCenter();
    ctx.setFont(lb.offset === 0 ? Font.boldSystemFont(lb.font) : Font.systemFont(lb.font));
    ctx.setTextColor(lb.offset === 0 ? fg : sub);
    ctx.drawTextInRect(lb.name, new Rect(lb.rect.x, lb.rect.y, lb.rect.w, lb.rect.h));
  }
}

function drawWidget(nearest, windows) {
  const W = 658, H = 310;
  const ctx = new DrawContext();
  ctx.size = new Size(W, H);
  ctx.opaque = false;
  ctx.respectScreenScale = true;

  const dark = Device.isUsingDarkAppearance();
  const fg = new Color(dark ? "#FFFFFF" : "#111111");
  const sub = new Color(dark ? "#BBBBBB" : "#555555");
  const dist = formatDistance(nearest.distance);

  if (windows.length === 1) {
    const win = windows[0];
    drawWindow(ctx, win, { x: 0, y: 0, w: W, h: H, topCount: 13, font: 20,
      minFont: 14, topMinFont: 13, legInset: 70, topY: 64, legBottom: 284, legLabelW: 110 }, fg, sub);
    // ∩ 內側中央：最近站 + 路線名/距離
    ctx.setTextAlignedCenter();
    ctx.setFont(Font.boldSystemFont(46));
    ctx.setTextColor(fg);
    ctx.drawTextInRect(nearest.name, new Rect(189, 156, 280, 56));
    ctx.setFont(Font.boldSystemFont(24));
    ctx.setTextColor(new Color(win.color));
    ctx.drawTextInRect(win.line, new Rect(189, 222, 280, 30));
    ctx.setFont(Font.systemFont(22));
    ctx.setTextColor(sub);
    ctx.drawTextInRect(dist, new Rect(189, 254, 280, 28));
  } else {
    // 轉乘站：左右各一條 ∩
    windows.slice(0, 2).forEach((win, i) => {
      const box = { x: i * 329, y: 0, w: 329, h: H, topCount: 9, font: 15,
        minFont: 12, topMinFont: 9, legInset: 42, topY: 60, legBottom: 284, legLabelW: 82 };
      drawWindow(ctx, win, box, fg, sub);
      // 路線名直式置於 ∩ 內側中央，距離置於其上
      ctx.setTextAlignedCenter();
      ctx.setFont(Font.systemFont(14));
      ctx.setTextColor(sub);
      ctx.drawTextInRect(dist, new Rect(box.x + 124, 98, 81, 18));
      ctx.setFont(Font.boldSystemFont(19));
      ctx.setTextColor(new Color(win.color));
      [...win.line].forEach((ch, ci) =>
        ctx.drawTextInRect(ch, new Rect(box.x + 152, 132 + ci * 21, 26, 22)));
    });
    // 中央分隔線
    ctx.setFillColor(sub);
    ctx.fillRect(new Rect(328, 24, 1.5, H - 48));
  }
  return ctx.getImage();
}

function messageWidget(title, body) {
  const w = new ListWidget();
  const t = w.addText(title); t.font = Font.boldSystemFont(16);
  w.addSpacer(6);
  const b = w.addText(body); b.font = Font.systemFont(13); b.textColor = Color.gray();
  return w;
}

async function buildWidget() {
  let loc;
  try {
    loc = await Location.current();
  } catch (e) {
    return messageWidget("🚇 捷運地圖",
      "無法取得定位。請到 iOS 設定 → 隱私權與安全性 → 定位服務，允許 Scriptable 使用定位後再試。");
  }
  if (!loc || typeof loc.latitude !== "number")
    return messageWidget("🚇 捷運地圖", "定位結果為空，請確認定位服務已開啟。");

  const nearest = nearestStation(loc.latitude, loc.longitude);
  const windows = windowsFor(nearest.name);
  const w = new ListWidget();
  w.setPadding(0, 0, 0, 0);
  const img = w.addImage(drawWidget(nearest, windows));
  img.imageSize = new Size(329, 155);
  // 建議系統約 15 分鐘後刷新（實際時機由 iOS 決定）
  w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);
  return w;
}

async function main(context) {
  const widget = await buildWidget();
  if (config.runsInWidget) {
    Script.setWidget(widget);
  } else {
    await widget.presentMedium();
  }
}

module.exports = { main, _test: { LINES, nearestStation, windowsFor, layoutWindow, estTextWidth } };
