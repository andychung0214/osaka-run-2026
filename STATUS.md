# Osaka Run 2026 · V13

2026-02-22 大阪馬拉松 GPX 原記錄 0–43,332.91 公尺。起點 34.68629437, 135.52055064，兩公里接點 34.69758967, 135.52205188，方位 274.79°，GPX 海拔 12 公尺。模型沿用起點向東、向北公尺座標與局部平面道路。坡度仍取軌跡估值。

make-motion.cjs 讀取 work/09.asf、09_01.amc、141.asf、141_16.amc，分別執行 node make-motion.cjs 09_01 與 node make-motion.cjs 141_16，重建 31 節點的 run13.json 與 wave13.json。動作以骨節端點插值套用至分件模型，未採連續皮膚權重或布料物理。跑者共用同一段跑步取樣，調整相位與頻率。第一人稱使用手腕和手肘軌跡，抬錶另外插值。揮手觀眾採捕捉資料，鼓掌等仍為程式動畫。node test-motion.cjs 驗證骨長及腕部位移，其他測試與離線封裝沿用 V12。

東野田南、桜宮橋東詰及約 2.36、2.65 公里路口按航照取樣補標線。新增的兩張照片無法確認單棟對應。前 2 公里仍有 201 筆僅有屋頂影像，航照原始解析度未升級。下一步需要有再利用授權、能對應立面位置與方位的街景素材。詳見 CREDITS.md。

# Osaka Run 2026 · V12

前 2 公里仍有 201 筆缺少可核實且可再利用的實景立面。片町 bldg_6038b689 西牆的上部五層及日文招牌依歷史照片估計，保留原模型下層。限速與禁止停車標誌位置為推估。全程 15 段橋面補上伸縮縫、柱腳及反光標示，造型為示意。尚未逐棟或逐路口核實比賽當日狀態。

原圖替換里程為 118、340、348、411、1493、2118、2284 公尺。PLATEAU 航照與地理院屋頂影像均未增加來源像素。共用 Catmull-Rom 放大取樣，斜視時請求最高 16 倍非等向性過濾，實際依裝置而定。

WebXR 手部模型預先計算握姿，執行時以手臂帶動整個手掌。跑者以八個關鍵姿勢插值及雙節腿部逆向運動學模擬，未採真人動作捕捉。觀眾加入持手機拍攝動作。樹冠及其投影依同一風場擺動。

執行 node build.cjs 後可依序執行 node test-atlas.cjs、node test.cjs 和 node test-navigation.cjs。離線版執行 python segments.py 及 node test-segment.cjs。

# Osaka Run 2026 · V11

anatomy.js 依肩、腰及腿部截面建立運動服與下肢，分批繪製並檢查容量。加速播放時跑者與觀眾使用受限的動畫時間，避免以比賽倍速快速揮動。手部、人物、裝備和服裝均為模擬，未依參賽者本人外形建模。路樹改用多層葉片與枝幹。改善接觸陰影、窗台及玻璃材質。

612 公尺的日本經濟新聞社原有航照，另疊加部分歷史街景。橋面新增弧形路燈及欄杆立柱。1,381 公尺的車庫與招牌依模型牆線示意。仍有 201 筆缺實景外牆。片町 927 公尺候選 950569 高度與輪廓不符，未套用。航照原圖解析度未提高。尚未逐棟核實全程街景與店家狀態。測試指令沿用 V9。

# Osaka Run 2026 · V10

起跑區採程式生成的立體桁架、燈具、護欄、旗幟、交通錐、枝幹與透明裁切葉片。起跑門放在 GPX 起點前方約 15 公尺以便觀看，非賽日實測。起跑時最多 88 名跑者，6:30 配速牌為模擬。路面、天空與活動標示採程序材質。地圖使用既有 PLATEAU 輪廓與水域。小螢幕依比例調整鏡頭與工具列。

前 2 公里舊版 389 及 413 公尺輪廓對應 PLATEAU 950638、950639，聯集交並比約 76%。新增 1 筆立面涵蓋，201 筆只有屋頂。V10 未取得更高解析度的航照原圖，也未完成其餘街景核對。起跑之後沿用既有路口、招牌及橋梁。

# Osaka Run 2026 · V9

前 2 公里按舊版建物 ID 統計，84 筆列航照、3 筆列照片及航照、3 筆列部分照片、202 筆僅有屋頂。另有片町局部街景投影沿用 V8。新增 6 個模型，含大阪府廳、大手前病院與追手門學院大手前高校。共 12 筆舊紀錄由只有屋頂改成有航照立面，包含 5 筆移除重疊舊外殼。原圖有陰影、遮擋與年代差異，尚未完成逐棟街景驗收。

2025 年度 PLATEAU 950847、950848 與 950567、950568 分別以兩棟為一組，對照舊輪廓聯集，交並比約 83%、77%。這些清單行列出整組 ID，非一對一對應。其他合併紀錄以建物高度、交疊及位置檢查。大阪府廳正面依新模型 32.03 公尺牆面分段投影，來源 5025 × 3769。單棟檢視最高以兩倍邊長繪製，像素預算 400 萬，航照原圖解析度維持不變。

前 4 公里共 708 筆屋頂航照，含 2 至 4 公里新增的 506 筆。分區建構材質。按地理院 Z18 影像估算府庁前、大手前、京阪東口、樋之口町 8 處行穿線與新銀橋位置。商店招牌仍為示意。

測試依序執行 node test-atlas.cjs、node build.cjs、node test-navigation.cjs、node test.cjs、python segments.py、node test-segment.cjs。建物及屋頂選單檢查每個選項對應的網址，不驗證外部全景。離線頁面載入逾時上限調至 20 秒，另檢查瀏覽器例外。

# Osaka Run 2026 · V8

選地標保留選項，手動移動時解除鎖定。地圖預設顯示當前 2 公里，可切換全程。照片對照時以照片取代地圖，關閉後恢復。時間軸維持全程比例，標示已跑範圍。node test-navigation.cjs 逐項核對地標的選項、經過時間、里程、賽段、時間軸、地圖及軌跡終點。另執行 node test-atlas.cjs、node test.cjs、node test-segment.cjs。

V8 依 2025 年版 PLATEAU 的 950742、950847、950575、950570、950608 五個建物及舊版輪廓比對。每筆舊輪廓至少 80% 在新版範圍內，四組合併輪廓交並比約 79% 至 87%，單筆約 64%。在場景移除 9 筆舊模型並加入 5 棟，不重複渲染。前 2 公里 72 筆有航照立面、6 筆部分地面影像、214 筆僅有屋頂影像。街景未完成逐棟驗收。全程 92 個航照模型。近距離以 Catmull-Rom 取樣，來源解析度未變。

片町 716 公尺可檢視局部街景照片投影。原照片拍攝角度、遮擋、裁切與年代有差異。天橋北側階梯、片町路燈與停止線均為推估。片町 1-8-15 的店家營業狀態不確定，改標建物名。

# Osaka Run 2026 · V7

V6 的 226 棟缺圖建物中，312、392、745 公尺各增加一棟航照立面。第 22 段增加一棟。這 4 棟的兩版官方 uro:buildingID 相同，輪廓交並比至少 55%。其餘保留 70% 門檻。航照立面採近距離局部銳化與最高 8 倍非等向性過濾，原始像素未增加。

前 2 公里其餘 223 棟依地理院照片投影屋頂，外牆仍待補圖。俯視影像可能有年代差異、樹蔭、屋頂偏移與相鄰建物遮擋。無逐棟地面街景驗收。商店位置使用 V5 與 V6 配對，片町及東野田町調整四處斑馬線，新舊銀橋統一拱高，舊橋拱段寬度調為 23 公尺。幾何與招牌仍為近似。

一般建構與測試依下方 V6 順序。重建原始資料時，執行 inventory.py、lod2.py 後再以 requests 執行 roofs.py。後者需要網路下載未備妥的圖磚。

# Osaka Run 2026 · V6

選「對照」後可依里程選取航照建物，切換「單棟檢視」與「賽道位置」。前 2 公里 292 棟中，6 棟有部分地面照片、60 棟有航照貼圖、226 棟仍缺影像。全線另新增 23 棟航照貼圖，分布在第 2、5、22 段。航照解析度有限，可能有遮擋、模糊或接縫。以上均未完成逐棟街景驗收。

## V6 資料處理與測試

一般建構直接使用已納入版本控制的 atlas、lod2.json 及 anchors.json。重新取樣時，先完成 V5 清單及 work/playable.json，將大阪市 2025 CityGML 沿線建築 GML 與對應 appearance 目錄保留相對路徑放入 work/new/udx/bldg，安裝 Shapely 2 後執行 python lod2.py。以建物輪廓交並比至少 70% 且與路徑至少相隔 2.8 公尺為篩選條件，排除已套用照片的模型。前述比率只量測幾何重疊。以 CityGML 原始 UV 投影，按距離載入貼圖。重新產生 city.json 時須同步執行此步驟。

依近地面牆線調整 792、900、906 公尺的店面方向與寬度。天橋高度、支柱、斑馬線與片町道路標線為估算，未完成天橋階梯及引道重建。V6 更新集中在 WebGL。套用順序為 node test-atlas.cjs、node build.cjs、node test.cjs、python segments.py、node test-segment.cjs。

# Osaka Run 2026 · V5

保留 V2 的座標基準與 V3 的里程接點。V5 以 WebGL 載入新增照片與街道資料，原始 Blender 檔為 V2 幾何。開啟「對照」可查看 11 棟建築，含前 2 公里 6 棟。灰色為無照片面，獨立檢視時暫時隱藏鄰棟以利比對。跑步時仍顯示周圍建物。JR 難波駅的 OCAT 入口參考照片拍於賽後。照片有透視、樹木、電線等遮擋，立面分段、樓高與開窗方位仍需現場照片複核。

以 Shapely 2 執行 python inventory.py 讀取 work/features.json，建立 docs/survey.csv，列出原始 GPX 每 50 m 折線兩側 60 m 內建物，每賽段每 ID 取最近點，保留重複經過。全程 10,347 個 ID、12,437 筆，第一段 292 筆。收錄範圍不等於可見範圍。照片檢視採具名建築，另含超出清單取樣距離的地標。外部街景連結為取景建議，未逐筆開啟驗收。下一步優先補齊大手前大學及片町沿線的授權照片，核對門面方向、路口斑馬線及店家現況。

安裝 osmium 4.4.0 後執行 python places.py work/kansai.osm.pbf 產生 places.json。以道路側候選牆面 9 m 內的具名節點推估 378 個店名位置，排除已查得關閉的らぁ麺 CLIFF。共 112 處路口投影，前 2 km 有 7 筆店面、8 處路口。中文操作介面保留日文地名。實景與推估來源詳見 [CREDITS.md](CREDITS.md)。

寝屋川橋按 94.5 m 長及 19 m 寬調整，銀橋鋼拱調整拱高並增加北側新桜宮橋 150 m 拱段。橫向間隔、照明與護欄為推估。跑者增加號碼布、髮型、配件與動作，觀眾增加拍手、揮手及休息姿勢。角色均為合成。測試方式沿用 V4，新增照片對照、各棟模型跳轉及 WebGL 降級檢查。

# Osaka Run 2026 · V4

沿用 V2 城市座標、V3 橋段與全程 GPX。第一人稱採 78° 垂直廣角，加入步伐側移、上下起伏與彎道預看。按 B 切換穩定模式，減少動態效果偏好預設啟用穩定模式。按 W 抬腕或放下。腕錶為 Garmin 風格示意，讀取相同的距離、50 m 區間配速與時間，無裝置連線。運鏡節奏不對應實錄步頻。觀眾、加油牌及商店均為虛構布景。橋段不放觀眾。

- 起點可由沿途地標選擇大阪府庁舎。main-hall.jpg 來自 KishujiRapid 的 [Osaka Prefectural Government Main Building view from Osaka Castle](https://commons.wikimedia.org/wiki/File:Osaka_Prefectural_Government_Main_Building_view_from_Osaka_Castle.jpg)，採 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。使用 1280 px 版本，以 UV 分區裁切投影至正面和兩翼，照片內有樹木遮擋，與模型輪廓存在近似對位。其他建築使用程序材質。照片內嵌於離線網頁。
- 765 m 招牌檢視點已看過畫面。後段由 PLATEAU 建物推估道路側立面，共有 21 個招牌檢視點，未逐店校對。保留 V2 的 work/playable.json，執行 python shops.py 可產生 shops.json。
- npm run build 後 npm test 測試桌機、手機尺寸、看錶、播放、穩定模式、音效、賽段跳轉與終點。python segments.py 及 node test-segment.cjs 用於封裝與測試。下一步取得具授權的大手前沿線立面照片，逐棟比對建築輪廓與視角。
# Osaka Run 2026 · V3

全程使用 V2 的座標基準與接點。V3 沿用 Blender 城市網格，新增部分在 WebGL 執行階段產生，未回寫 V2 的 .blend。建構與啟動方式沿用 V2。Web Audio 由使用者按下「音效關」後啟用，播放時合成鞋底、風聲、人群背景及水聲。快轉時腳步頻率維持在可聽範圍。陰影會依經過時間、方向與天氣改變，未重建當日實測光照。

## 立面與橋梁

- [大阪府本館建築說明](https://www.pref.osaka.lg.jp/o040080/otemaemachi/honkan-top/honkan-touroku.html) 提供白色擬石磚、花崗岩與水平分層設計參考。窗框、玻璃反射及路面為程序材質，未使用照片貼圖。
- [大阪市桜宮橋資料](https://www.city.osaka.lg.jp/toshikeikaku/page/0000196224.html) 提供最大支間 104 m。1881–1985 m 配置鋼拱，拱高、吊桿及斜撐為推估。寝屋川橋 566–664 m 配置平面橋體、欄杆及路燈。橋位核對參照 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) 與 PLATEAU 道路屬性。
- 全程以 [日本國土地理院向量圖磚](https://maps.gsi.go.jp/development/vt.html) experimental_bvmap 第 15 級的水域與標籤加工。共 15 處水域交會，後段橋面為概略位置，未逐橋核實上下層、橋型及護欄。水面以相對路面 −4 m 表示。
- 後段從 PLATEAU 自動挑選 41 個具名建物檢視點，名稱以圖資年份為準。樹位僅依水域及建物、道路邊界推估，未核對現地樹種。下一步先核對天神橋與淀屋橋高程及橋體。

## 重建衍生資料

保留 V2 的 work/udx 和 work/features.json。執行 npm install --prefix work @mapbox/vector-tile@3 pbf@5，將 water.mjs 複製到 work 後在專案根目錄執行 node work/water.mjs。依序執行 python rivers.py、python bridges.py 和 python streets.py。水域與道路交會結果供人工對照 crossings.js 的橋段，water.json 與 streets.json 由建構程式打包。npm test 以 Edge 驗證地標、線上版操作與音訊狀態。python segments.py 後以 node test-segment.cjs 驗證離線版。
# Osaka Run 2026 · V2

圖資來源與加工說明見 README。採 EPSG 6697 的經緯度，以起點 34.68629437、135.52055064 為原點，經度每度 91400 m，緯度每度 111200 m，Blender X 東、Y 北、Z 上。道路單層地面設為 0，儀表沿用 GPX。0–2000 m 交接點請見 stations.csv，終點 34.69758967、135.52205188，朝向 274.79°，GPX 高 12 m、坡度 −0.35%。1620 m 視覺轉角為局部座標 (518,1225)，GPS 地圖與時間未修改。

使用 Python 3.12 安裝 remotezip、shapely 2，依序執行 download.py、extract.py、verify.py。使用 Blender 4.3.2 執行 blender -b --factory-startup -P model.py 產生 work/osaka.blend 及 city.json，再 npm run build。osaka-v2.blend 保存同版網格，程序外牆、柱廊、路標及植栽在 plateau.js 和 scene.js。府廳圖徵為 bldg_8aa84423-433f-4f9d-924c-f2801d83fc5b，圖資高度 40.7 m。

沿線 38 組圖幅。前 2 km 補點後連續折線與建物無相交，簡化道路面累計缺口 0.137 m，未扣除多邊形內環。後段沿 GPS 路徑留 3.15 m 淨距，裁切 135 個輪廓。柏油色賽道、窗戶、柱廊及斑馬線等細節為推估。未核實 2026 現況，未逐段確認橋梁、地形、車道與號誌。已在 Edge 測試地標、22 段切換、播放、手機尺寸與終點。下一步依 2–4 km 交管圖核對橋面、上下層及路口，逐段取代裁切。
# Osaka Run 2026 · v1
[線上回放](https://andychung0214.github.io/osaka-run-2026/) ｜ [2026 大會資料](https://www.osaka-marathon.com/2026/info/history/pdf/material43.pdf)

2026-02-22 大阪馬拉松。全馬 42.195 km。個人 Garmin GPX 以水平球面距離累計 43,332.909 m，經過 22,349 秒。保留 GPS 漂移與停留，不代表晶片成績。僅公開衍生軌跡、相對時間與高程，未授權另行散布原始 GPX。

使用 [race-course-rehearsal](https://github.com/peiwen2015/race-course-rehearsal-skill) 的 sample_route.py 每 50 m 取樣，check_route.py 通過 868 點結構檢查。stations.csv 保存所有接點經緯度、北向順時針方位、高程與估算坡度。import.py 依距離內插時間至 route.json。以目前位置為原點，東北方向換算公尺後投影至跑者右方，前方用相對里程近似。道路為單層平面，彎道簡化，樓房與跑者為程序產生。未使用 PLATEAU，未逐點核實橋梁、折返與街景。下一步先以當屆交管圖及建物圖資核對前 2 km。

使用 Node 22.22.3 以上相容版本，npm ci 後執行 npm run build。Angular 與 Three.js 原始檔在根目錄，docs/index.html 可離線開啟。npm test 以 Edge 測試播放、跳段、50 m 前進、手機尺寸切換與終點。全程可跳轉，未逐公尺實跑驗收。
已安裝指定 Skill 時，可執行 python segments.py 在 release 產生 22 份獨立 HTML，再執行 node test-segment.cjs 查看首段接續。封裝識別里程四捨五入至 0.1 m。
