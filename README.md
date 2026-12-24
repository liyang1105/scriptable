# Scriptable 腳本

## 天氣小工具（weather-widget.js）

依目前位置顯示天氣的 Scriptable 小工具，支援桌面小工具與鎖定畫面
（accessoryInline / accessoryRectangular / accessoryCircular）。
點 widget 會開啟 iOS 天氣 App。

### 安裝

只需要安裝一個檔案：把 `weather-widget.js` 放進 Scriptable
（iCloud Drive 的 Scriptable 資料夾，或在 App 內新增腳本貼上內容），
再把小工具加到桌面、選擇這個腳本即可。不需要其他安裝步驟。

`scripts/weather-widget.main.js` 是主腳本，由 `weather-widget.js`
自動下載，請勿直接安裝。

### 自動更新

- `weather-widget.js` 是固定的入口（loader），內含更新邏輯，
  本身不會被更新覆寫。
- 它每 6 小時檢查一次 `manifest/stable.json`，有新版就下載主腳本
  到快取、驗證版本標記與大小後才切換；新版執行失敗會自動退回
  上一版（last-good），不會因為主腳本壞掉就無法更新。
- 在 Scriptable App 內執行腳本可開啟維護選單（強制更新、清除快取）。

### 隱私說明

天氣資料由作者的後端服務提供。執行時，腳本會取得裝置目前位置，
並把經緯度傳送到作者後端（n8n.liyang.dev）查詢天氣。
不接受定位傳送的話，請不要安裝這個腳本。

## 捷運地圖（mrt-widget.js）

台北捷運中型桌面小工具：依目前位置顯示最近的捷運站，
以及該站前後各延伸 10 站，路線以主線橫排＋支線分岔顯示（像真捷運圖）：
中和新蘆線的迴龍/蘆洲、新北投支線、小碧潭支線會從分岔站拉出，
轉乘站上下同時顯示兩條主線。
定位與最近站計算都在裝置本機完成，不送出座標。

### 安裝

只需要安裝一個檔案：把 `mrt-widget.js` 放進 Scriptable
（iCloud Drive 的 Scriptable 資料夾，或在 App 內新增腳本貼上內容），
先在 App 內執行一次授權定位，再把中型小工具加到桌面、
選擇這個腳本即可。不需要其他安裝步驟。

`scripts/mrt-widget.main.js` 是主腳本，由 `mrt-widget.js`
自動下載更新（方式同天氣小工具），請勿直接安裝。

## example/

`example/` 內是參考範例，非本 repo 作者原創，僅供學習參考。
