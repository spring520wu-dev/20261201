// sketch.js - 負責整合 p5.js 2D 膠囊標籤疊加層、集章進度與地點說明、Three.js 渲染器與球面攝影機

let threeScene; // 宣告 Three.js 3D 場景物件變數
let camera; // 宣告 Three.js 透視攝影機物件變數
let renderer; // 宣告 Three.js WebGL 渲染器物件變數
let p5OverlayCanvas; // 宣告疊加在 3D 畫布正上方的 p5.js 透明 2D 畫布變數
let travelersList = []; // 宣告用來存放場景中 NPC 行人與單車騎士的陣列
let playerController = null; // 宣告玩家角色控制器物件變數
let clickableGrounds = []; // 宣告存放可點擊行走的平台與橋面網格陣列
let stampSpotsList = []; // 宣告存放 5 個集章點狀態與座標的陣列
let activeSpotInfo = null; // 宣告目前顯示在下方說明欄的集章點物件（null 代表尚未觸發）
let lastTime = 0; // 宣告記錄上一幀時間戳記的變數

let viewSize = 26; // 宣告控制攝影機距離（縮放大小）的變數 viewSize，預設為 26
let camPitchDeg = 42; // 宣告攝影機俯視角度（度數），範圍 15 度到 90 度
let camYawDeg = 45; // 宣告攝影機水平旋轉角度（度數），預設 45 度
let isLeftDragging = false; // 宣告布林值，記錄目前是否正在按住滑鼠左鍵
let prevMouseX = 0; // 宣告記錄上一幀滑鼠 X 座標的變數
let pressStartX = 0; // 宣告記錄滑鼠左鍵按下瞬間的 X 座標
let pressStartY = 0; // 宣告記錄滑鼠左鍵按下瞬間的 Y 座標
let isHoveringUI = false; // 宣告布林值，記錄滑鼠目前是否停留在左側設定面板上

const raycaster = new THREE.Raycaster(); // 建立 Three.js 射線投射器，用來偵測滑鼠點擊在 3D 平台上的位置
const mouseNDC = new THREE.Vector2(); // 建立二維向量，儲存轉換後的標準化設備座標
const projVec = new THREE.Vector3(); // 建立三維向量，用來將 3D 集章點座標投影成 2D 螢幕像素座標

function setup() { // p5.js 預設的初始化函式，程式啟動時執行一次
  // 1. 先建立底層的 Three.js 3D 場景與 WebGL 渲染器
  threeScene = new THREE.Scene(); // 建立 Three.js 的 3D 場景實例
  threeScene.background = new THREE.Color(0xb3e5fc); // 設定天空與遠景背景顏色為清澈的淺藍色
  threeScene.fog = new THREE.FogExp2(0xb3e5fc, 0.008); // 加入淡藍色指數霧氣

  const aspect = window.innerWidth / window.innerHeight; // 計算目前瀏覽器視窗的長寬比
  camera = new THREE.PerspectiveCamera(42, aspect, 0.1, 500); // 建立透視攝影機
  updateCameraPosition(); // 根據初始角度與 viewSize 設定攝影機位置

  renderer = new THREE.WebGLRenderer({ antialias: true }); // 建立開啟反鋸齒的 WebGL 渲染器
  renderer.setSize(window.innerWidth, window.innerHeight); // 設定渲染器輸出尺寸填滿瀏覽器視窗
  renderer.setPixelRatio(window.devicePixelRatio); // 配合高解析度螢幕設定像素密度比例
  renderer.shadowMap.enabled = true; // 開啟即時陰影貼圖功能
  renderer.shadowMap.type = THREE.PCFSoftShadowMap; // 設定柔和陰影貼圖類型
  renderer.domElement.style.position = 'fixed'; // 固定定位於視窗左上角
  renderer.domElement.style.top = '0'; // 貼齊視窗頂部
  renderer.domElement.style.left = '0'; // 貼齊視窗左側
  renderer.domElement.style.zIndex = '1'; // 設定圖層順序為 1（底層 3D 畫面）
  document.body.appendChild(renderer.domElement); // 將 Three.js 畫布加入網頁主體

  // 2. 建立透明疊加在 3D 畫布正上方的 p5.js 2D 畫布（用來繪製白色膠囊標籤、集章進度與說明卡片）
  p5OverlayCanvas = createCanvas(window.innerWidth, window.innerHeight); // 建立全螢幕 p5.js 2D 畫布
  p5OverlayCanvas.style('position', 'fixed'); // 固定定位與 Three.js 畫布完全重疊
  p5OverlayCanvas.style('top', '0'); // 貼齊頂部
  p5OverlayCanvas.style('left', '0'); // 貼齊左側
  p5OverlayCanvas.style('z-index', '2'); // 設定圖層順序為 2（疊加在 3D 畫布上方）
  p5OverlayCanvas.style('pointer-events', 'none'); // 讓滑鼠事件穿透畫布並統一由 p5.js 監聽函式處理

  setupLights(); // 設定環境光與投射柔和陰影的太陽光

  const sceneData = buildSceneContent(threeScene); // 呼叫 scene.js 建構完整 3D 場景並取得回傳物件
  travelersList = sceneData.travelers; // 取得 NPC 路人陣列
  playerController = sceneData.player; // 取得玩家角色控制器
  clickableGrounds = sceneData.clickableGrounds; // 取得可點擊的平台與橋面網格清單
  stampSpotsList = sceneData.stampSpots; // 取得 5 個集章點資料陣列

  createCharacterCustomUI(); // 呼叫函式建立左上角的「玩家角色客製化設定面板」
  lastTime = millis(); // 記錄初始時間（毫秒）
} // 結束 p5.js setup 函式

function createCharacterCustomUI() { // 定義使用 p5.js DOM 建立角色客製化控制面板的函式
  const panel = createDiv(''); // 建立面板外層容器 div
  panel.position(16, 16); // 將面板固定在視窗左上角（距離左邊 16px、頂部 16px）
  panel.style('z-index', '10'); // 設定最高圖層順序確保可自由操作表單
  panel.style('background', 'rgba(255, 255, 255, 0.9)'); // 設定半透明純白毛玻璃底色
  panel.style('backdrop-filter', 'blur(6px)'); // 加入背景模糊濾鏡提升質感
  panel.style('padding', '14px 16px'); // 設定內邊距
  panel.style('border-radius', '14px'); // 設定圓角外框
  panel.style('box-shadow', '0 6px 18px rgba(0, 0, 0, 0.15)'); // 加入柔和立體陰影
  panel.style('font-family', 'sans-serif'); // 設定無襯線字體
  panel.style('font-size', '14px'); // 設定文字大小
  panel.style('color', '#263238'); // 設定深炭灰色文字
  panel.style('width', '215px'); // 設定面板寬度為 215 像素
  panel.style('user-select', 'none'); // 防止拖曳時誤選文字

  // 監聽滑鼠進出面板事件，避免在面板上操作時誤觸 3D 場景點擊移動
  panel.mouseOver(() => { isHoveringUI = true; }); // 滑鼠進入面板時標記為 true
  panel.mouseOut(() => { isHoveringUI = false; }); // 滑鼠離開面板時標記為 false

  const title = createDiv('🎨 玩家角色設定'); // 建立面板標題
  title.parent(panel); // 放入面板容器
  title.style('font-weight', 'bold'); // 設定粗體字
  title.style('font-size', '16px'); // 設定標題字級
  title.style('margin-bottom', '10px'); // 設定下方間距
  title.style('border-bottom', '2px solid #ffca28'); // 加入金黃色底線裝飾
  title.style('padding-bottom', '6px'); // 設定底部內距

  // 1. 玩家暱稱輸入框
  const nameLabel = createDiv('玩家暱稱：'); // 建立暱稱標籤
  nameLabel.parent(panel); // 放入面板
  nameLabel.style('margin-bottom', '4px'); // 設定下邊距

  const nameInput = createInput(playerController.options.nickname); // 建立文字輸入框並帶入預設暱稱
  nameInput.parent(panel); // 放入面板
  nameInput.style('width', '100%'); // 寬度填滿面板
  nameInput.style('box-sizing', 'border-box'); // 包含內邊距計算寬度
  nameInput.style('padding', '5px 8px'); // 設定輸入框內距
  nameInput.style('margin-bottom', '10px'); // 設定下邊距
  nameInput.style('border', '1px solid #b0bec5'); // 設定淺灰邊框
  nameInput.style('border-radius', '6px'); // 設定圓角
  nameInput.input(() => { // 監聽輸入框內容改變事件
    playerController.rebuildModel({ nickname: nameInput.value() }); // 即時重建角色頭頂暱稱
  }); // 結束暱稱輸入監聽

  // 2. 上衣顏色選擇器
  const shirtRow = createDiv(''); // 建立橫向排列列
  shirtRow.parent(panel); // 放入面板
  shirtRow.style('display', 'flex'); // 彈性盒子排版
  shirtRow.style('justify-content', 'space-between'); // 左右對齊
  shirtRow.style('align-items', 'center'); // 垂直置中
  shirtRow.style('margin-bottom', '8px'); // 設定下邊距
  createSpan('上衣顏色：').parent(shirtRow); // 加入左側文字標籤
  const shirtPicker = createColorPicker(playerController.options.shirtColor); // 建立顏色選擇器
  shirtPicker.parent(shirtRow); // 放入橫向列
  shirtPicker.input(() => { // 監聽顏色挑選改變事件
    playerController.rebuildModel({ shirtColor: shirtPicker.value() }); // 即時更新上衣顏色
  }); // 結束上衣顏色監聽

  // 3. 頭髮顏色選擇器
  const hairRow = createDiv(''); // 建立橫向排列列
  hairRow.parent(panel); // 放入面板
  hairRow.style('display', 'flex'); // 彈性盒子排版
  hairRow.style('justify-content', 'space-between'); // 左右對齊
  hairRow.style('align-items', 'center'); // 垂直置中
  hairRow.style('margin-bottom', '10px'); // 設定下邊距
  createSpan('頭髮顏色：').parent(hairRow); // 加入左側文字標籤
  const hairPicker = createColorPicker(playerController.options.hairColor); // 建立頭髮顏色選擇器
  hairPicker.parent(hairRow); // 放入橫向列
  hairPicker.input(() => { // 監聽顏色挑選改變事件
    playerController.rebuildModel({ hairColor: hairPicker.value() }); // 即時更新頭髮顏色
  }); // 結束頭髮顏色監聽

  // 4. 是否戴帽子勾選框
  const hatCheck = createCheckbox(' 戴向日葵帽子', playerController.options.hasHat); // 建立勾選框
  hatCheck.parent(panel); // 放入面板
  hatCheck.style('margin-bottom', '6px'); // 設定下邊距
  hatCheck.changed(() => { // 監聽勾選狀態改變事件
    playerController.rebuildModel({ hasHat: hatCheck.checked() }); // 即時穿戴或脫下帽子
  }); // 結束帽子勾選監聽

  // 5. 是否背背包勾選框
  const packCheck = createCheckbox(' 背薄荷綠背包', playerController.options.hasBackpack); // 建立勾選框
  packCheck.parent(panel); // 放入面板
  packCheck.style('margin-bottom', '6px'); // 設定下邊距
  packCheck.changed(() => { // 監聽勾選狀態改變事件
    playerController.rebuildModel({ hasBackpack: packCheck.checked() }); // 即時背上或卸下背包
  }); // 結束背包勾選監聽

  // 6. 是否帶著寵物勾選框
  const petCheck = createCheckbox(' 帶著小寵物散步', playerController.options.hasPet); // 建立勾選框
  petCheck.parent(panel); // 放入面板
  petCheck.style('margin-bottom', '10px'); // 設定下邊距
  petCheck.changed(() => { // 監聽勾選狀態改變事件
    playerController.rebuildModel({ hasPet: petCheck.checked() }); // 即時召喚或收回小寵物
  }); // 結束寵物勾選監聽

  // 7. 底部操作說明提示字
  const tip = createDiv('💡 點擊白色膠囊標籤或地面可走過去<br>🖱️ 按住左鍵拖曳可旋轉視角'); // 建立操作提示說明
  tip.parent(panel); // 放入面板
  tip.style('font-size', '12px'); // 設定較小提示字級
  tip.style('color', '#546e7a'); // 設定藍灰色提示文字
  tip.style('line-height', '1.4'); // 設定行高
  tip.style('border-top', '1px solid #eceff1'); // 加入上方分隔線
  tip.style('padding-top', '6px'); // 設定上方內距
} // 結束 createCharacterCustomUI 函式

function setupLights() { // 定義設定場景燈光與柔和陰影的函式
  const hemiLight = new THREE.HemisphereLight(0xffffff, 0x81d4fa, 0.72); // 建立半球光讓繽紛色彩更粉嫩通透
  hemiLight.position.set(0, 40, 0); // 將半球光置於正上方
  threeScene.add(hemiLight); // 加入 3D 場景

  const dirLight = new THREE.DirectionalLight(0xfffde7, 0.92); // 建立模擬溫暖陽光的平行方向光
  dirLight.position.set(18, 28, 14); // 設定平行光從右上方斜向照射
  dirLight.castShadow = true; // 開啟陰影投射功能

  dirLight.shadow.mapSize.width = 2048; // 設定陰影貼圖寬度為 2048 像素
  dirLight.shadow.mapSize.height = 2048; // 設定陰影貼圖高度為 2048 像素
  dirLight.shadow.camera.near = 1; // 設定陰影攝影機最近計算距離
  dirLight.shadow.camera.far = 80; // 設定陰影攝影機最遠計算距離

  const d = 24; // 設定陰影涵蓋範圍半徑
  dirLight.shadow.camera.left = -d; // 左邊界
  dirLight.shadow.camera.right = d; // 右邊界
  dirLight.shadow.camera.top = d; // 上邊界
  dirLight.shadow.camera.bottom = -d; // 下邊界
  dirLight.shadow.bias = -0.0005; // 微小偏移消除表面陰影條紋

  threeScene.add(dirLight); // 加入 3D 場景
} // 結束 setupLights 函式

function updateCameraPosition() { // 定義根據 viewSize、俯視角與水平角更新攝影機位置的函式
  const targetCenter = new THREE.Vector3(-3, 0, -2); // 設定攝影機注視的三座平台幾何中心
  const pitchRad = THREE.MathUtils.degToRad(camPitchDeg); // 將俯視角度轉換為弧度
  const yawRad = THREE.MathUtils.degToRad(camYawDeg); // 將水平旋轉角度轉換為弧度

  const horizDist = viewSize * Math.cos(pitchRad); // 計算水平投影距離
  const offsetY = viewSize * Math.sin(pitchRad); // 計算垂直高度偏移
  const offsetX = horizDist * Math.sin(yawRad); // 計算 X 軸偏移量
  const offsetZ = horizDist * Math.cos(yawRad); // 計算 Z 軸偏移量

  camera.position.set( // 設定透視攝影機空間座標
    targetCenter.x + offsetX, // X 座標
    targetCenter.y + offsetY, // Y 座標
    targetCenter.z + offsetZ // Z 座標
  ); // 結束座標設定
  camera.lookAt(targetCenter); // 始終朝向三座平台中心點
  camera.updateMatrixWorld(); // 立即更新攝影機世界矩陣以便 2D 標籤精準投影
} // 結束 updateCameraPosition 函式

function handleSceneClick(screenX, screenY) { // 定義處理滑鼠單擊事件（優先檢查是否點到 p5.js 白色膠囊標籤，其次檢查地面）
  if (isHoveringUI || !playerController) return; // 若滑鼠正在操作左上角角色設定面板則略過

  // 1. 優先檢查玩家是否直接點擊在 5 個集章點的「p5.js 白色膠囊標籤」上
  for (let i = stampSpotsList.length - 1; i >= 0; i--) { // 由上層往下層逐一檢查每個標籤的點擊範圍
    const spot = stampSpotsList[i]; // 取得集章點物件
    const box = spot.screenPos.box; // 取得該標籤目前在 2D 螢幕上的碰撞矩形
    if (spot.screenPos.visible && box) { // 若標籤正在畫面內顯示
      if (screenX >= box.x && screenX <= box.x + box.w && screenY >= box.y && screenY <= box.y + box.h) { // 判斷滑鼠點擊座標是否落在白色膠囊標籤內
        setPlayerDestination(playerController, spot.x, spot.z); // 讓玩家角色自動跨橋走往該集章點中心！
        return; // 已觸發標籤點擊移動，直接結束函式不需再做地面射線檢測
      } // 結束矩形碰撞判斷
    } // 結束標籤可見判斷
  } // 結束標籤點擊檢查迴圈

  // 2. 若沒有點到膠囊標籤，則改用 Raycaster 射線偵測是否點擊在浮島平台或橋面上
  mouseNDC.x = (screenX / window.innerWidth) * 2 - 1; // 將螢幕 X 座標轉換為標準化座標（-1 到 +1）
  mouseNDC.y = -(screenY / window.innerHeight) * 2 + 1; // 將螢幕 Y 座標轉換為標準化座標（-1 到 +1）

  raycaster.setFromCamera(mouseNDC, camera); // 從透視攝影機朝滑鼠方向發射射線
  const intersects = raycaster.intersectObjects(clickableGrounds, false); // 計算與可點擊平台及橋面的交點

  if (intersects.length > 0) { // 如果有擊中平台或橋面
    const hitPoint = intersects[0].point; // 取得第一個 3D 交點座標
    if (hitPoint.y >= 0.7) { // 確認擊中的是平台頂面或橋面
      setPlayerDestination(playerController, hitPoint.x, hitPoint.z); // 設定目的地並自動規劃過橋路線
    } // 結束高度確認
  } // 結束射線擊中判斷
} // 結束 handleSceneClick 函式

function drawStampCapsuleLabels() { // 定義使用 p5.js 在 5 個集章點上方繪製白色膠囊標籤（編號＋名稱）的函式
  textFont('sans-serif'); // 設定無襯線字體
  textSize(13); // 設定標籤字體大小為 13 像素
  textStyle(BOLD); // 設定粗體字
  textAlign(CENTER, CENTER); // 設定文字水平與垂直置中對齊

  let hoveringAnyLabel = false; // 記錄滑鼠是否正懸停在任一個白色膠囊標籤上

  stampSpotsList.forEach(spot => { // 逐一將 5 個集章點的 3D 空間座標投影到 2D 螢幕上並繪製
    projVec.set(spot.x, 1.45, spot.z); // 設定標籤懸浮在集章點圓圈正上方（Y = 1.45 高度）
    projVec.project(camera); // 使用 Three.js 攝影機將 3D 世界座標投影為標準化設備座標

    if (projVec.z > 1) { // 若點位落在攝影機後方則不顯示
      spot.screenPos.visible = false; // 標記為不可見
      return; // 跳過繪製
    } // 結束攝影機後方檢查

    const sx = (projVec.x * 0.5 + 0.5) * width; // 換算成 p5.js 畫布的 X 像素座標
    const sy = (-projVec.y * 0.5 + 0.5) * height; // 換算成 p5.js 畫布的 Y 像素座標

    // 組合顯示文字：「編號 ＋ 名稱」（若已蓋章則前方加上綠色打勾符號）
    const labelText = spot.stamped ? `✔ #${spot.id} ${spot.name}` : `#${spot.id} ${spot.name}`; // 組合標籤文字
    const padX = 14; // 設定膠囊左右內邊距
    const boxW = textWidth(labelText) + padX * 2; // 根據文字寬度動態計算膠囊總寬度
    const boxH = 30; // 設定膠囊總高度為 30 像素
    const boxX = sx - boxW / 2; // 計算膠囊左上角 X 座標
    const boxY = sy - boxH / 2; // 計算膠囊左上角 Y 座標

    // 儲存碰撞框供滑鼠點擊標籤時判定使用
    spot.screenPos = { // 更新該集章點的 2D 螢幕位置資訊
      x: sx, // 中心 X
      y: sy, // 中心 Y
      visible: true, // 目前可見
      box: { x: boxX, y: boxY, w: boxW, h: boxH } // 儲存矩形碰撞框
    }; // 結束 screenPos 更新

    // 檢查滑鼠目前是否正指著這個白色膠囊標籤（產生懸停放大互動回饋）
    const isHovered = !isHoveringUI && mouseX >= boxX && mouseX <= boxX + boxW && mouseY >= boxY && mouseY <= boxY + boxH; // 判斷滑鼠懸停
    if (isHovered) hoveringAnyLabel = true; // 標記有懸停在標籤上

    push(); // 保存 p5.js 繪圖狀態
    // 1. 繪製從膠囊標籤底部指向地面圓圈的小引導線與圓點
    stroke(spot.stamped ? '#2e7d32' : '#f57c00'); // 根據是否蓋章設定引導線顏色（綠或橘）
    strokeWeight(2); // 設定線條粗細
    line(sx, boxY + boxH, sx, sy + 22); // 畫一條短短的垂直指示線指向地面圓圈

    // 2. 繪製膠囊標籤的柔和投影
    noStroke(); // 關閉陰影邊框
    fill(0, 0, 0, 38); // 半透明黑色投影
    rect(boxX, boxY + 3, boxW, boxH, boxH / 2); // 繪製圓角半徑為高度一半的純膠囊形狀

    // 3. 繪製白色膠囊主體（滑鼠移上去時外框會變亮高亮）
    fill(255, 255, 255, 248); // 純白色膠囊背景（幾乎不透明確保文字清晰）
    stroke(spot.stamped ? '#4caf50' : (isHovered ? '#ff5722' : '#ff9800')); // 已蓋章為綠框，未蓋章為橘框
    strokeWeight(isHovered ? 3 : 2.2); // 滑鼠移上去時邊框加粗
    rect(boxX, boxY, boxW, boxH, boxH / 2); // 使用 p5.js rect() 繪製圓角膠囊外框

    // 4. 繪製膠囊內的「編號＋名稱」文字
    noStroke(); // 關閉文字描邊
    fill(spot.stamped ? '#2e7d32' : '#263238'); // 已蓋章顯示深綠色文字，未蓋章顯示深炭灰文字
    text(labelText, sx, sy + 1); // 在膠囊正中央繪製文字
    pop(); // 恢復 p5.js 繪圖狀態
  }); // 結束 5 個集章點標籤繪製迴圈

  // 若滑鼠移到膠囊標籤上，將游標切換為手指點擊圖示（pointer）提升操作直覺性
  cursor(hoveringAnyLabel ? HAND : ARROW); // 動態切換滑鼠游標樣式
} // 結束 drawStampCapsuleLabels 函式

function drawHUDAndInfoCards() { // 定義繪製「左上角集章進度」、「全部集滿完成訊息」與「下方地點說明卡片」的函式
  const stampedCount = stampSpotsList.filter(s => s.stamped).length; // 計算目前已蓋章的地點數量
  const totalCount = stampSpotsList.length; // 取得總集章點數量（5 個）
  const isAllCompleted = stampedCount === totalCount; // 判斷是否已集滿全部 5 個章

  push(); // 保存 p5.js 繪圖狀態
  textFont('sans-serif'); // 設定無襯線字體

  // 1. 左上角顯示集章進度面板（緊鄰角色設定面板右側，X = 250, Y = 16）
  const progX = 250; // 左上角進度卡 X 座標（避開寬度 215px 的角色面板）
  const progY = 16; // 左上角進度卡 Y 座標
  const progW = 240; // 進度卡寬度
  const progH = 68; // 進度卡高度

  noStroke(); // 關閉邊框
  fill(0, 0, 0, 35); // 柔和陰影
  rect(progX, progY + 4, progW, progH, 14); // 繪製陰影圓角矩形

  fill(255, 255, 255, 235); // 半透明純白背景
  stroke(isAllCompleted ? '#4caf50' : '#ff9800'); // 全部集滿變綠框，進行中為橘框
  strokeWeight(2); // 設定邊框粗細
  rect(progX, progY, progW, progH, 14); // 繪製進度卡片主體

  noStroke(); // 關閉文字描邊
  fill('#263238'); // 深炭灰文字色
  textAlign(LEFT, TOP); // 文字靠左上對齊
  textSize(15); // 設定標題字級
  textStyle(BOLD); // 設定粗體
  text(`🏅 集章進度：${stampedCount} / ${totalCount}`, progX + 16, progY + 12); // 顯示集章數字進度

  // 繪製 5 顆視覺化小圓章燈號（已蓋章亮綠色、未蓋章顯示淺灰橘框）
  for (let i = 0; i < totalCount; i++) { // 逐一繪製 5 個小圓章狀態燈
    const dotX = progX + 26 + i * 28; // 計算每個圓章的 X 座標
    const dotY = progY + 47; // 計算每個圓章的 Y 座標
    if (stampSpotsList[i].stamped) { // 若該集章點已蓋章
      fill('#4caf50'); // 填滿鮮綠色
      noStroke(); // 無邊框
      circle(dotX, dotY, 18); // 繪製實心綠圓
      fill(255); // 白色編號
      textAlign(CENTER, CENTER); // 置中對齊
      textSize(11); // 小字級
      text(i + 1, dotX, dotY + 1); // 顯示編號 1~5
    } else { // 若尚未蓋章
      fill('#fff3e0'); // 淺橘底色
      stroke('#ff9800'); // 橘色外框
      strokeWeight(1.5); // 細邊框
      circle(dotX, dotY, 18); // 繪製空心圓框
      noStroke(); // 無邊框
      fill('#e65100'); // 深橘色編號
      textAlign(CENTER, CENTER); // 置中對齊
      textSize(11); // 小字級
      text(i + 1, dotX, dotY + 1); // 顯示編號 1~5
    } // 結束單顆燈號判斷
  } // 結束 5 顆燈號繪製迴圈

  // 2. 若 5 個集章點全部集滿，在畫面中央上方顯示祝賀完成訊息横幅
  if (isAllCompleted) { // 當集滿全部 5 個章時
    const bannerW = 420; // 完成橫幅寬度
    const bannerH = 54; // 完成橫幅高度
    const bannerX = width / 2 - bannerW / 2; // 水平置中於螢幕中央
    const bannerY = 96; // 位於頂部下方避免遮擋左上角面板

    noStroke(); // 關閉邊框
    fill(0, 0, 0, 45); // 陰影
    rect(bannerX, bannerY + 4, bannerW, bannerH, 27); // 膠囊形陰影

    fill('#2e7d32'); // 慶祝深綠色底色
    stroke('#ffd54f'); // 金黃色喜慶邊框
    strokeWeight(3); // 粗邊框
    rect(bannerX, bannerY, bannerW, bannerH, 27); // 繪製圓角膠囊完成橫幅

    noStroke(); // 關閉文字描邊
    fill('#ffffff'); // 純白文字
    textAlign(CENTER, CENTER); // 文字正中央對齊
    textSize(17); // 醒目字體大小
    textStyle(BOLD); // 粗體字
    text('🎉 恭喜完成！已集滿全部 5 個浮島秘境印章！', width / 2, bannerY + bannerH / 2 + 1); // 顯示完成訊息
  } // 結束全部集滿完成訊息判斷

  // 3. 若玩家已走進過任一集章點，在畫面下方顯示該地點的介紹說明卡片
  if (activeSpotInfo) { // 當有啟動中的地點資訊時
    const cardW = min(540, width - 40); // 卡片寬度最大 540px（並隨窄視窗自動縮放）
    const cardH = 88; // 卡片高度 88 像素
    const cardX = width / 2 - cardW / 2; // 水平置中於畫面正下方
    const cardY = height - cardH - 22; // 距離視窗底部 22 像素

    noStroke(); // 關閉邊框
    fill(0, 0, 0, 45); // 柔和陰影
    rect(cardX, cardY + 5, cardW, cardH, 16); // 繪製陰影

    fill(255, 255, 255, 242); // 純白微透明背景卡片
    stroke('#4caf50'); // 已蓋章地點使用清新綠色邊框
    strokeWeight(2.5); // 邊框粗細
    rect(cardX, cardY, cardW, cardH, 16); // 繪製下方地點說明卡片

    noStroke(); // 關閉文字描邊
    textAlign(LEFT, TOP); // 文字靠左對齊
    fill('#2e7d32'); // 深綠色標題字
    textSize(16); // 標題字級
    textStyle(BOLD); // 粗體
    text(`📍 第 ${activeSpotInfo.id} 站｜${activeSpotInfo.name}（已蓋章 ✔）`, cardX + 20, cardY + 14); // 顯示集章點編號與名稱

    fill('#37474f'); // 深藍灰色內文字
    textSize(14); // 說明內文字級
    textStyle(NORMAL); // 一般字重
    text(activeSpotInfo.description, cardX + 20, cardY + 42, cardW - 40, 40); // 在指定寬度內自動換行顯示地點介紹說明
  } // 結束下方地點說明卡片判斷

  pop(); // 恢復 p5.js 繪圖狀態
} // 結束 drawHUDAndInfoCards 函式

function draw() { // p5.js 預設的連續動畫迴圈函式
  const currentTime = millis(); // 取得目前經過的總毫秒數
  const deltaTime = Math.min((currentTime - lastTime) / 1000, 0.1); // 計算兩幀時間差（秒）
  lastTime = currentTime; // 更新上一幀時間戳記

  updateTravelers(travelersList, deltaTime); // 更新場景中所有 NPC 路人與單車的位置與動作
  updatePlayer(playerController, deltaTime); // 更新玩家角色移動、跨橋尋路與手腳擺動動畫

  // 即時檢查玩家是否走進 5 個橘色圓圈範圍內，若進入則自動蓋章、圓圈變綠並更新下方地點說明
  checkStampCollection(playerController, stampSpotsList, enteredSpot => { // 傳入進入集章點時的更新回呼
    activeSpotInfo = enteredSpot; // 將最新踩到的集章點設為下方說明欄顯示內容
  }); // 結束集章範圍偵測

  // 1. 渲染底層 Three.js 3D 場景
  renderer.render(threeScene, camera); // 使用 Three.js 渲染器繪製當前 3D 畫面

  // 2. 清空上層透明 p5.js 2D 畫布並繪製所有 2D 介面元素
  clear(); // 清除上一幀的 2D 畫面保留透明背景
  drawStampCapsuleLabels(); // 在 5 個集章點上方繪製白色膠囊標籤（編號＋名稱）
  drawHUDAndInfoCards(); // 繪製左上角集章進度、全部集滿完成訊息與下方地點說明卡片
} // 結束 p5.js draw 函式

function mouseMoved() { // p5.js 滑鼠移動事件
  if (isHoveringUI) return; // 在左側設定面板上操作時不改變俯視角
  camPitchDeg = map(mouseY, 0, height, 90, 15, true); // 將滑鼠上下位置映射為 90 度到 15 度俯視角
  updateCameraPosition(); // 更新攝影機位置
} // 結束 mouseMoved 函式

function mousePressed() { // p5.js 滑鼠按下事件
  if (isHoveringUI) return; // 點擊設定面板時忽略
  if (mouseButton === LEFT) { // 若按下滑鼠左鍵
    isLeftDragging = true; // 開啟左鍵拖曳標記
    prevMouseX = mouseX; // 記錄上一幀 X 座標
    pressStartX = mouseX; // 記錄按下瞬間的起始 X 座標
    pressStartY = mouseY; // 記錄按下瞬間的起始 Y 座標
  } // 結束左鍵判斷
} // 結束 mousePressed 函式

function mouseDragged() { // p5.js 滑鼠按住拖曳事件
  if (isHoveringUI) return; // 在設定面板上拖曳時忽略
  if (isLeftDragging) { // 若按住左鍵拖曳
    const deltaX = mouseX - prevMouseX; // 計算水平位移差
    camYawDeg -= deltaX * 0.4; // 旋轉攝影機水平角度
    prevMouseX = mouseX; // 更新上一幀 X 座標
  } // 結束水平旋轉判斷

  camPitchDeg = map(mouseY, 0, height, 90, 15, true); // 同步更新 90 到 15 度俯視角
  updateCameraPosition(); // 更新攝影機位置
} // 結束 mouseDragged 函式

function mouseReleased() { // p5.js 滑鼠放開事件
  if (mouseButton === LEFT && isLeftDragging) { // 若放開的是滑鼠左鍵
    isLeftDragging = false; // 關閉左鍵拖曳狀態標記
    const dragDist = dist(pressStartX, pressStartY, mouseX, mouseY); // 計算從按下到放開滑鼠移動的總像素距離
    if (dragDist < 5 && !isHoveringUI) { // 若滑鼠移動小於 5 像素，代表玩家是「單純點擊」而非拖曳旋轉鏡頭
      handleSceneClick(mouseX, mouseY); // 優先檢查是否點到白色膠囊標籤，否則觸發點擊地面移動
    } // 結束單純點擊判斷
  } // 結束左鍵放開判斷
} // 結束 mouseReleased 函式

function mouseWheel(event) { // p5.js 滑鼠滾輪事件
  if (isHoveringUI) return; // 在設定面板上滾動時忽略
  viewSize += event.delta * 0.015; // 增減縮放距離 viewSize
  viewSize = constrain(viewSize, 10, 55); // 限制縮放範圍在 10 到 55 之間
  updateCameraPosition(); // 更新攝影機位置
  return false; // 防止網頁跟著捲動
} // 結束 mouseWheel 函式

function windowResized() { // p5.js 瀏覽器視窗大小改變事件
  if (!camera || !renderer) return; // 安全檢查
  camera.aspect = window.innerWidth / window.innerHeight; // 更新攝影機畫面長寬比
  camera.updateProjectionMatrix(); // 更新投影矩陣
  renderer.setSize(window.innerWidth, window.innerHeight); // 調整 Three.js 渲染器尺寸
  resizeCanvas(window.innerWidth, window.innerHeight); // 同步調整 p5.js 透明 2D 畫布尺寸
} // 結束 windowResized 函式