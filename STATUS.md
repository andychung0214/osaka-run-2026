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

