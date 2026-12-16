# Osaka Run 2026 · v1
[線上回放](https://andychung0214.github.io/osaka-run-2026/) ｜ [2026 大會資料](https://www.osaka-marathon.com/2026/info/history/pdf/material43.pdf)

2026-02-22 大阪馬拉松。全馬 42.195 km。個人 Garmin GPX 以水平球面距離累計 43,332.909 m，經過 22,349 秒。保留 GPS 漂移與停留，不代表晶片成績。僅公開衍生軌跡、相對時間與高程，未授權另行散布原始 GPX。

使用 [race-course-rehearsal](https://github.com/peiwen2015/race-course-rehearsal-skill) 的 sample_route.py 每 50 m 取樣，check_route.py 通過 868 點結構檢查。stations.csv 保存所有接點經緯度、北向順時針方位、高程與估算坡度。import.py 依距離內插時間至 route.json。以目前位置為原點，東北方向換算公尺後投影至跑者右方，前方用相對里程近似。道路為單層平面，彎道簡化，樓房與跑者為程序產生。未使用 PLATEAU，未逐點核實橋梁、折返與街景。下一步先以當屆交管圖及建物圖資核對前 2 km。

使用 Node 22.22.3 以上相容版本，npm ci 後執行 npm run build。Angular 與 Three.js 原始檔在根目錄，docs/index.html 可離線開啟。npm test 以 Edge 測試播放、跳段、50 m 前進、手機尺寸切換與終點。全程可跳轉，未逐公尺實跑驗收。
已安裝指定 Skill 時，可執行 python segments.py 在 release 產生 22 份獨立 HTML，再執行 node test-segment.cjs 查看首段接續。封裝識別里程四捨五入至 0.1 m。
