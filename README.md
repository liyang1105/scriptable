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

## TimeTree 最近事件（timetree-nearest-widget.js）

顯示指定 TimeTree 行事曆「當下進行中」的事件（多筆逐列顯示）；
沒有進行中的事件時，顯示最近的下一件（同一開始時間多筆全顯示）。
URL 參數 `calendar=all` 則把該帳號全部行事曆合併判斷，
標題顯示「全部行事曆」，每筆事件標示所屬行事曆。
中型小工具為主，也支援小/大型與鎖定畫面。點 widget 開啟 TimeTree 網站。
抓取失敗時會顯示上次成功的離線快取；但 webhook 回 HTTP 404（後端換了
URL、舊網址失效）時會直接顯示「URL 已失效」與換新方式，不用快取掩蓋。
在 Scriptable App 內執行時會提示貼上新 URL 存回 Keychain；若舊 URL 是
填在小工具參數欄位，仍須自己把參數換成新 URL（原有查詢參數照留）。

這個腳本本身不內建任何私人網址：它呼叫的是你自己的「最近事件」
webhook（例如自架 n8n 的 GET webhook，回傳
`{ok, calendar:{id,name}, calendars:[{id,name}], mode:"ongoing"|"upcoming"|"none", events:[{title, allDay, startTaipei, endTaipei, location, calendarId, calendarName}]}`；
`calendar=all` 時 `calendar` 為 `{id:null, name:"全部行事曆"}`）。

### 安裝與設定

1. 把 `timetree-nearest-widget.js` 放進 Scriptable
   （iCloud Drive 的 Scriptable 資料夾，或在 App 內新增腳本貼上內容）。
   `scripts/timetree-nearest-widget.main.js` 是主腳本，由 loader
   自動下載更新（方式同天氣小工具），請勿直接安裝。
2. 把中型小工具加到桌面、選擇這個腳本。
3. 長按小工具 → 編輯小工具 → 把你的最近事件 webhook 完整 URL
   貼到「參數」欄位。URL 可帶參數選帳號與行事曆，例如
   `https://你的網域/webhook/你的路徑?account=account1&calendar=你的行事曆名稱`
   （參數省略時用後端預設值）。
   想看全部行事曆合併的最近事件，改加 `?calendar=all`
   （例如 `https://你的網域/webhook/你的路徑?calendar=all`，
   或在既有參數後加 `&calendar=all`）；同時給 `calendarId` 時以
   `calendarId` 為準。
   也可以改在 Scriptable App 內執行一次本腳本，依提示貼上 URL，
   會存進裝置 Keychain（小工具參數優先於 Keychain）。

設定成功後，小工具會顯示行事曆名稱（`calendar=all` 時為「全部行事曆」，
每筆事件另標示所屬行事曆）、「進行中」或「下一件」標示，
以及每筆事件的標題與時間；沒設定參數時會顯示設定提示。

### 隱私說明

webhook URL 等同鑰匙（知道網址的人就能讀你的行程），
請勿分享、勿貼到公開處。腳本只會連到你填的那個 URL，
事件快取只存在裝置本機。

## example/

`example/` 內是參考範例，非本 repo 作者原創，僅供學習參考。
