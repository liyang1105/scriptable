// @scriptable-auto-update id=mrt-widget version=1.0.0
// 捷運地圖主腳本，由 mrt-widget.js（loader）自動下載更新，請勿直接安裝此檔。

// 捷運地圖 — Scriptable 中型 widget
// 每次 widget 刷新時以 Location.current() 直接取得手機座標，
// 程式內計算最近的台北捷運站，顯示該站左右各延伸 5 站。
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

// 該站所屬每條線的 ±5 站視窗；端點不足就到端點為止，不越界。
// 回傳 [{line, color, stations:[{name, offset}]}]，offset 0 = 最近站。
function windowsFor(stationName) {
  const out = [];
  for (const line of LINES) {
    const i = line.stations.findIndex(s => s[0] === stationName);
    if (i < 0) continue;
    const from = Math.max(0, i - 5), to = Math.min(line.stations.length - 1, i + 5);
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
// 排版計算：左右 padding 各 16px，可用寬 626px；11 欄等寬，每欄 56.9px，
// 站名直式逐字排列（字級 17px、字距 18px），最長站名 6 字 = 108px 高。
// 兩條線時：標題 34px + 每條路線帶 128px（線名 20 + 路線線/圓點 16 +
// 直式站名 92，5 字內全顯示，6 字站名以 15px 字級縮排）×2 = 290px ≤ 310。
// 一條線時字級放大。欄位固定等寬，站名不裁切、不重疊、不跳動。
function drawWidget(nearest, windows) {
  const W = 658, H = 310, PAD = 16;
  const ctx = new DrawContext();
  ctx.size = new Size(W, H);
  ctx.opaque = false;
  ctx.respectScreenScale = true;
  ctx.setTextAlignedCenter();

  const dark = Device.isUsingDarkAppearance();
  const fg = new Color(dark ? "#FFFFFF" : "#111111");
  const sub = new Color(dark ? "#AAAAAA" : "#666666");

  // 標題：最近站 + 距離
  ctx.setTextAlignedLeft();
  ctx.setFont(Font.boldSystemFont(30));
  ctx.setTextColor(fg);
  ctx.drawTextInRect("🚇 " + nearest.name, new Rect(PAD, 6, 420, 36));
  ctx.setFont(Font.systemFont(22));
  ctx.setTextColor(sub);
  ctx.drawTextInRect(formatDistance(nearest.distance), new Rect(W - PAD - 180, 12, 180, 30));

  ctx.setTextAlignedCenter();
  const two = windows.length > 1;
  const bandH = two ? 132 : 240;
  const nameFont = two ? 17 : 24;
  const charStep = two ? 17 : 26;

  windows.slice(0, 2).forEach((win, bi) => {
    const top = 42 + bi * bandH;
    // 線名 + 路線色塊
    ctx.setFillColor(new Color(win.color));
    ctx.fillRect(new Rect(PAD, top + 2, 26, 14));
    ctx.setFont(Font.boldSystemFont(19));
    ctx.setTextColor(fg);
    ctx.drawTextInRect(win.line, new Rect(PAD + 34, top - 3, 300, 24));

    const cols = 11; // 固定 11 欄（offset -5..+5），端點缺站留空欄，寬度不跳動
    const colW = (W - PAD * 2) / cols;
    const lineY = top + 30;
    // 路線線
    ctx.setFillColor(new Color(win.color));
    const first = win.stations[0].offset + 5, last = win.stations[win.stations.length - 1].offset + 5;
    ctx.fillRect(new Rect(PAD + colW * (first + 0.5), lineY - 3,
      colW * (last - first), 6));

    for (const st of win.stations) {
      const cx = PAD + colW * (st.offset + 5.5);
      const isHere = st.offset === 0;
      // 圓點（最近站放大 + 白邊）
      const r = isHere ? 13 : 8;
      if (isHere) { ctx.setFillColor(fg); ctx.fillEllipse(new Rect(cx - r - 3, lineY - r - 3, (r + 3) * 2, (r + 3) * 2)); }
      ctx.setFillColor(new Color(win.color));
      ctx.fillEllipse(new Rect(cx - r, lineY - r, r * 2, r * 2));
      // 直式站名
      const chars = [...st.name];
      const fs = chars.length > 5 && two ? 14 : nameFont;
      const step = chars.length > 5 && two ? 14 : charStep;
      ctx.setFont(isHere ? Font.boldSystemFont(fs) : Font.systemFont(fs));
      ctx.setTextColor(isHere ? fg : sub);
      chars.forEach((ch, ci) => {
        ctx.drawTextInRect(ch, new Rect(cx - colW / 2, lineY + 14 + ci * step, colW, step + 4));
      });
    }
  });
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

module.exports = { main };
