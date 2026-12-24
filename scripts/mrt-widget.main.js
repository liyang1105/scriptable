// @scriptable-auto-update id=mrt-widget version=1.2.0
// 捷運地圖主腳本，由 mrt-widget.js（loader）自動下載更新，請勿直接安裝此檔。

// 捷運地圖 — Scriptable 中型 widget
// 每次 widget 刷新時以 Location.current() 直接取得手機座標，
// 程式內計算最近的台北捷運站，顯示該站前後各延伸 10 站，路線以主線橫排＋支線分岔（像真捷運圖）填滿 widget。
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

// ---------- 路線圖資料（主線 + 支線分岔） ----------
// 把該站所屬序列分組：中和新蘆線兩分支合併成一張圖（另一分支從大橋頭
// 拉出）、支線與母線合併成一張圖（新北投/小碧潭從分岔站拉出），
// 其餘每條線一張圖。轉乘站因此最多兩張圖，上下各一條主線橫排。
const BRANCH_INFO = [
  { seq: "新北投支線", parent: "淡水信義線", fork: "北投", stub: "新北投支線" },
  { seq: "小碧潭支線", parent: "松山新店線", fork: "七張", stub: "小碧潭支線" },
];
const ORANGE_FORK = "大橋頭"; // 中和新蘆線分岔站，兩序列 index 11

function seqByName(name) { return LINES.find(l => l.name === name); }
function seqIndex(seq, name) { return seq.stations.findIndex(s => s[0] === name); }

// 以 centerName 為中心取 ±10 站視窗，端點不足到端點為止、缺站留空欄。
function buildDiagram(seq, centerName, title) {
  const i = seqIndex(seq, centerName);
  const from = Math.max(0, i - 10), to = Math.min(seq.stations.length - 1, i + 10);
  const stations = [];
  for (let j = from; j <= to; j++)
    stations.push({ name: seq.stations[j][0], offset: j - i, isNearest: false });
  return {
    title: title || seq.name, color: seq.color, seqName: seq.name,
    centerName, centerIndex: i, stations,
    moreBefore: from > 0, moreAfter: to < seq.stations.length - 1,
    termini: [
      { name: seq.stations[0][0], inWindow: from === 0 },
      { name: seq.stations[seq.stations.length - 1][0],
        inWindow: to === seq.stations.length - 1 },
    ],
    forkOffset: null, branch: null,
  };
}

// 把支線掛到主線圖上：分岔站在視窗內才畫；支線站以「經分岔站距最近站
// ≤10 站」為顯示範圍，超出範圍只畫短 stub + 方向標籤。
// branchStations: [{name, dist(距分岔站站數), isNearest}]
function attachBranch(diagram, seq, forkName, branchStations, stubLabel, endLabel) {
  const forkOffset = seqIndex(seq, forkName) - diagram.centerIndex;
  if (Math.abs(forkOffset) > 10) return;
  diagram.forkOffset = forkOffset;
  const viaBase = Math.abs(forkOffset);
  const included = branchStations.filter(s => viaBase + s.dist <= 10);
  diagram.branch = {
    stations: included,
    truncated: included.length > 0 && included.length < branchStations.length,
    stubLabel: included.length === 0 ? stubLabel : null,
    endLabel: included.length > 0 && included.length < branchStations.length
      ? endLabel : null,
  };
}

function diagramsFor(stationName) {
  const diagrams = [], seen = new Set();
  for (const seq of LINES) {
    const idx = seqIndex(seq, stationName);
    if (idx < 0) continue;
    const branchInfo = BRANCH_INFO.find(b => b.seq === seq.name);
    const isOrange = seq.name.startsWith("中和新蘆線");
    const key = isOrange ? "中和新蘆線" : branchInfo ? branchInfo.parent : seq.name;
    if (seen.has(key)) continue;
    seen.add(key);

    if (branchInfo && stationName !== branchInfo.fork) {
      // 最近站在支線上（新北投/小碧潭）：主線以分岔站為中心照樣呈現，
      // 最近站標在支線站上。
      const parent = seqByName(branchInfo.parent);
      const d = buildDiagram(parent, branchInfo.fork,
        branchInfo.parent + "·" + branchInfo.seq);
      attachBranch(d, parent, branchInfo.fork,
        [{ name: stationName, dist: 1, isNearest: true }], null, null);
      diagrams.push(d);
    } else if (isOrange) {
      // 主線選最近站所在分支；共用段/分岔站以迴龍為主線，蘆洲拉支線。
      const luSeq = seqByName("中和新蘆線·蘆洲");
      const huiSeq = seqByName("中和新蘆線·迴龍");
      const luIdx = seqIndex(luSeq, stationName);
      const mainSeq = luIdx > seqIndex(luSeq, ORANGE_FORK) ? luSeq : huiSeq;
      const otherSeq = mainSeq === luSeq ? huiSeq : luSeq;
      const d = buildDiagram(mainSeq, stationName, "中和新蘆線");
      const forkIdx = seqIndex(otherSeq, ORANGE_FORK);
      const branchStations = otherSeq.stations.slice(forkIdx + 1)
        .map((s, i) => ({ name: s[0], dist: i + 1, isNearest: false }));
      const otherTerminus = otherSeq.stations[otherSeq.stations.length - 1][0];
      attachBranch(d, mainSeq, ORANGE_FORK, branchStations,
        "往" + otherTerminus, "往" + otherTerminus);
      diagrams.push(d);
    } else {
      const d = buildDiagram(seq, stationName);
      const info = BRANCH_INFO.find(b => b.parent === seq.name);
      if (info) {
        const branchSeq = seqByName(info.seq);
        const branchStations = branchSeq.stations.slice(1)
          .map(s => ({ name: s[0], dist: 1, isNearest: s[0] === stationName }));
        attachBranch(d, seq, info.fork, branchStations, info.stub, null);
      }
      diagrams.push(d);
    }
  }
  for (const d of diagrams)
    for (const st of d.stations) st.isNearest = st.name === stationName;
  return diagrams;
}

// ---------- 繪圖（中型 widget 約 329×155pt，以 2x 繪製 658×310） ----------
// 主線橫排 + 支線分岔，像真捷運圖：
// - 單線：頂部最近站大字 + 路線名/距離；主線橫貫、最近站置中高亮、
//   前後各 10 站（端點不足留空欄、版面固定），站名直式排在主線上方；
//   支線從分岔站斜向拉到下方橫排，站名上下交錯。無支線時主線下移、
//   下方標兩端方向（往端點站）。
// - 轉乘站兩條線：上下各一條主線橫排（各 ±10 站），站名水平上下交錯
//   （有支線時三排全在主線上方、支線在下方，站名兩排交錯），
//   路線名以路線色標在頂部右側、與上下順序對應。
// - 支線方向以向右為自然方向，右側空間不足（站距 <30px）才向左折。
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

// 直式站名的排字單位：中文字逐字、英數連續段（如 101）併為一單位。
function verticalTokens(name) {
  const tokens = [];
  let ascii = "";
  for (const ch of name) {
    if (/[0-9A-Za-z]/.test(ch)) { ascii += ch; continue; }
    if (ascii) { tokens.push(ascii); ascii = ""; }
    tokens.push(ch);
  }
  if (ascii) tokens.push(ascii);
  return tokens;
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

// 水平標籤：rect 寬 = 估計字寬 + 8 padding，置中於 cx 並夾在畫布內。
function hLabel(text, cx, y, font, opts) {
  const w = estTextWidth(text, font) + 8;
  return Object.assign({
    text, font, vertical: false, bold: false, colorRole: "sub",
    rect: { x: clamp(cx - w / 2, 6, 652 - w), y, w, h: font + 3 },
  }, opts || {});
}

// 計算一張路線圖在 band 內的座標（純函式，可單元測試）。
// mode: "single"（直式站名）或 "transfer"（水平交錯站名）
function layoutDiagram(diagram, band, mode) {
  const single = mode === "single";
  const hasBranch = !!diagram.branch;
  const leftX = 34, rightX = 624, step = (rightX - leftX) / 20;
  const mainY = single ? band.y + (hasBranch ? 132 : 160)
                       : band.y + (hasBranch ? 72 : 68);
  const branchY = single ? band.y + 210 : band.y + 118;
  const xFor = o => leftX + (o + 10) * step;
  const points = [], labels = [], segments = [];
  const seg = (x1, y1, x2, y2, role, width) =>
    segments.push({ x1, y1, x2, y2, color: diagram.color, colorRole: role, width });

  // 主線（視窗外還有站時向外延伸一小段，表示路線繼續）
  const sts = diagram.stations;
  const lineFrom = xFor(sts[0].offset) - (diagram.moreBefore ? 16 : 0);
  const lineTo = xFor(sts[sts.length - 1].offset) + (diagram.moreAfter ? 16 : 0);
  seg(lineFrom, mainY, lineTo, mainY, "line", single ? 7 : 6);

  for (const st of sts) {
    const px = xFor(st.offset);
    points.push({ name: st.name, x: px, y: mainY, color: diagram.color,
      r: st.isNearest ? (single ? 11 : 9.5) : (single ? 7 : 6),
      isNearest: st.isNearest, isFork: st.offset === diagram.forkOffset });
    if (single) {
      const tokens = verticalTokens(st.name);
      const labelBottom = mainY - 16, availH = labelBottom - (band.y + 4);
      let font = Math.min(20, availH / (tokens.length * 1.08));
      font = Math.max(13, Math.floor(font * 2) / 2);
      const h = tokens.length * font * 1.08;
      labels.push({ text: st.name, tokens, font, vertical: true,
        bold: st.isNearest, colorRole: st.isNearest ? "fg" : "sub",
        rect: { x: px - (font + 4) / 2, y: labelBottom - h, w: font + 4, h } });
    } else {
      const cycle = hasBranch ? 3 : 4;
      const row = ((st.offset + 10) % cycle + cycle) % cycle;
      const rowsY = hasBranch
        ? [band.y + 6, band.y + 26, band.y + 46]
        : [band.y + 8, band.y + 30, band.y + 84, band.y + 106];
      const font = fitFont(st.name, 15.5, cycle * step - 16, 10.5);
      labels.push(hLabel(st.name, px, rowsY[row], font,
        { bold: st.isNearest, colorRole: st.isNearest ? "fg" : "sub" }));
      // 交錯標籤的引線，把站名連回主線圓點
      const above = row < 2;
      seg(px, above ? rowsY[row] + font + 3 : rowsY[row],
          px, mainY + (above ? -9 : 9), "tick", 1.5);
    }
  }

  // 無支線的單線：主線下方標兩端方向
  if (single && !hasBranch) {
    const [t0, t1] = diagram.termini;
    if (!t0.inWindow)
      labels.push(hLabel("往 " + t0.name,
        24 + estTextWidth("往 " + t0.name, 17) / 2, mainY + 24, 17));
    if (!t1.inWindow)
      labels.push(hLabel("往 " + t1.name,
        634 - estTextWidth("往 " + t1.name, 17) / 2, mainY + 24, 17));
  }

  // 支線分岔
  if (hasBranch) {
    const forkX = xFor(diagram.forkOffset);
    const branch = diagram.branch;
    const branchFont = single ? 16 : 14;
    const firstGap = single ? 38 : 36;
    const count = branch.stations.length;
    if (count === 0) {
      // stub：支線站在顯示範圍外，只畫短斜線 + 方向標籤
      const dir = 652 - forkX >= 110 ? 1 : -1;
      seg(forkX, mainY, forkX + dir * 36, branchY, "line", single ? 7 : 6);
      seg(forkX + dir * 36, branchY, forkX + dir * 54, branchY, "line", single ? 7 : 6);
      labels.push(hLabel(branch.stubLabel, forkX + dir * 54 +
        dir * (estTextWidth(branch.stubLabel, branchFont) / 2 + 8),
        branchY - branchFont / 2 - 1, branchFont, { bold: true }));
    } else {
      const endExtra = branch.endLabel
        ? estTextWidth(branch.endLabel, branchFont) + 52 : 34;
      const spacingFor = avail => count > 1
        ? (avail - firstGap - endExtra) / (count - 1) : 48;
      const rightSpacing = spacingFor(652 - forkX);
      const leftSpacing = spacingFor(forkX - 6);
      let dir = 1;
      if (!(rightSpacing >= 30 || (count === 1 && 652 - forkX >= firstGap + 34))
          && leftSpacing > rightSpacing) dir = -1;
      const spacing = clamp(dir > 0 ? rightSpacing : leftSpacing, 24, 48);
      const bPoints = branch.stations.map((s, i) => ({
        name: s.name, x: forkX + dir * (firstGap + i * spacing), y: branchY,
        color: diagram.color, r: s.isNearest ? (single ? 11 : 9.5) : (single ? 7 : 6),
        isNearest: s.isNearest, isFork: false,
      }));
      seg(forkX, mainY, bPoints[0].x, branchY, "line", single ? 7 : 6);
      const last = bPoints[bPoints.length - 1];
      seg(bPoints[0].x, branchY,
        last.x + (branch.truncated ? dir * 16 : 0), branchY, "line", single ? 7 : 6);
      points.push(...bPoints);
      branch.stations.forEach((s, i) => {
        const font = fitFont(s.name, branchFont, spacing * 2 - 14, 10.5);
        const y = single
          ? (i % 2 === 0 ? branchY + 14 : branchY - 36)
          : (i % 2 === 0 ? branchY - 40 : branchY - 22);
        labels.push(hLabel(s.name, bPoints[i].x, y, font,
          { bold: s.isNearest, colorRole: s.isNearest ? "fg" : "sub" }));
      });
      if (branch.endLabel) {
        const text = dir > 0 ? branch.endLabel + " ›" : "‹ " + branch.endLabel;
        labels.push(hLabel(text, last.x + dir *
          (estTextWidth(text, branchFont) / 2 + 40),
          branchY - branchFont / 2 - 1, branchFont, { bold: true }));
      }
    }
  }
  return { points, labels, segments };
}

// 整張 widget 的版面（純函式）：header + 一或兩張路線圖。
function layoutAll(nearest, diagrams) {
  const used = diagrams.slice(0, 2);
  const labels = [], points = [], segments = [];
  const dist = formatDistance(nearest.distance);
  if (used.length === 1) {
    const d = used[0];
    labels.push(hLabel(nearest.name,
      24 + estTextWidth(nearest.name, 40) / 2, 6, 40,
      { bold: true, colorRole: "fg" }));
    const title = d.title + " · " + dist;
    const maxW = 634 - 24 - estTextWidth(nearest.name, 40) - 24;
    const font = fitFont(title, 22, maxW, 15);
    labels.push(hLabel(title, 634 - estTextWidth(title, font) / 2, 18, font,
      { bold: true, colorRole: "line", color: d.color }));
    const lay = layoutDiagram(d, { x: 0, y: 58, w: 658, h: 252 }, "single");
    labels.push(...lay.labels); points.push(...lay.points);
    segments.push(...lay.segments);
  } else {
    labels.push(hLabel(nearest.name,
      24 + estTextWidth(nearest.name, 34) / 2, 1, 34,
      { bold: true, colorRole: "fg" }));
    labels.push(hLabel(dist,
      38 + estTextWidth(nearest.name, 34) + estTextWidth(dist, 19) / 2, 10, 19));
    used.forEach((d, i) => {
      labels.push(hLabel(d.title, 634 - estTextWidth(d.title, 16) / 2,
        i * 17, 16, { bold: true, colorRole: "line", color: d.color }));
      const lay = layoutDiagram(d, { x: 0, y: 36 + i * 137, w: 658, h: 137 },
        "transfer");
      labels.push(...lay.labels); points.push(...lay.points);
      segments.push(...lay.segments);
    });
    segments.push({ x1: 24, y1: 172.5, x2: 634, y2: 172.5,
      colorRole: "tick", width: 1 });
  }
  return { labels, points, segments, diagramsUsed: used.length };
}

function drawLayout(ctx, layout, fg, sub) {
  const colorOf = item => item.colorRole === "fg" ? fg
    : item.colorRole === "line" ? new Color(item.color) : sub;
  for (const s of layout.segments) {
    ctx.setStrokeColor(colorOf(s));
    ctx.setLineWidth(s.width);
    const path = new Path();
    path.move(new Point(s.x1, s.y1));
    path.addLine(new Point(s.x2, s.y2));
    ctx.addPath(path);
    ctx.strokePath();
  }
  for (const pt of layout.points) {
    const r = pt.isFork && !pt.isNearest ? pt.r + 1.5 : pt.r;
    if (pt.isNearest) {
      ctx.setFillColor(fg);
      ctx.fillEllipse(new Rect(pt.x - r - 3, pt.y - r - 3, (r + 3) * 2, (r + 3) * 2));
    }
    ctx.setFillColor(new Color(pt.color));
    ctx.fillEllipse(new Rect(pt.x - r, pt.y - r, r * 2, r * 2));
  }
  ctx.setTextAlignedCenter();
  for (const lb of layout.labels) {
    ctx.setTextColor(colorOf(lb));
    if (lb.vertical) {
      const charH = lb.font * 1.08;
      lb.tokens.forEach((token, i) => {
        const fs = token.length > 1 ? lb.font * 0.72 : lb.font;
        ctx.setFont(lb.bold ? Font.boldSystemFont(fs) : Font.systemFont(fs));
        ctx.drawTextInRect(token,
          new Rect(lb.rect.x, lb.rect.y + i * charH, lb.rect.w, charH));
      });
    } else {
      ctx.setFont(lb.bold ? Font.boldSystemFont(lb.font) : Font.systemFont(lb.font));
      ctx.drawTextInRect(lb.text,
        new Rect(lb.rect.x, lb.rect.y, lb.rect.w, lb.rect.h));
    }
  }
}

function drawWidget(nearest, diagrams) {
  const ctx = new DrawContext();
  ctx.size = new Size(658, 310);
  ctx.opaque = false;
  ctx.respectScreenScale = true;
  const dark = Device.isUsingDarkAppearance();
  const fg = new Color(dark ? "#FFFFFF" : "#111111");
  const sub = new Color(dark ? "#BBBBBB" : "#555555");
  drawLayout(ctx, layoutAll(nearest, diagrams), fg, sub);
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
  const diagrams = diagramsFor(nearest.name);
  const w = new ListWidget();
  w.setPadding(0, 0, 0, 0);
  const img = w.addImage(drawWidget(nearest, diagrams));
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

module.exports = { main, _test: { LINES, nearestStation, windowsFor, diagramsFor, layoutDiagram, layoutAll, estTextWidth } };
