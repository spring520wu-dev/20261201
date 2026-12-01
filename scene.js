// scene.js - 負責建立繽紛色彩 3D 場景、NPC 路人、玩家可自訂角色、跨橋尋路與 5 個 3D 集章點圓圈

function createStripeTexture() { // 定義建立黑白斜條紋貼圖的函式
  const canvas = document.createElement('canvas'); // 建立離屏 HTML5 Canvas 畫布
  canvas.width = 128; // 設定畫布寬度為 128 像素
  canvas.height = 128; // 設定畫布高度為 128 像素
  const ctx = canvas.getContext('2d'); // 取得 2D 繪圖上下文環境

  ctx.fillStyle = '#ffffff'; // 設定填滿顏色為純白色
  ctx.fillRect(0, 0, 128, 128); // 將整張畫布填滿白色作為底色

  ctx.fillStyle = '#263238'; // 設定填滿顏色為深炭黑藍色
  for (let i = -128; i < 256; i += 32) { // 使用迴圈每隔 32 像素繪製一條斜線
    ctx.beginPath(); // 開始新的繪圖路徑
    ctx.moveTo(i, 0); // 移動畫筆到頂部起始點
    ctx.lineTo(i + 16, 0); // 畫線到頂部右側 16 像素處
    ctx.lineTo(i - 112, 128); // 斜向畫線到底部左側形成斜條紋
    ctx.lineTo(i - 128, 128); // 畫線回到底部起始點閉合形狀
    ctx.closePath(); // 封閉當前繪圖路徑
    ctx.fill(); // 將斜條紋路徑填滿深色
  } // 結束斜條紋繪製迴圈

  const texture = new THREE.CanvasTexture(canvas); // 將 Canvas 轉換為 Three.js 紋理貼圖物件
  texture.wrapS = THREE.RepeatWrapping; // 設定貼圖在水平方向可重複平鋪
  texture.wrapT = THREE.RepeatWrapping; // 設定貼圖在垂直方向可重複平鋪
  texture.repeat.set(6, 1); // 設定水平重複 6 次、垂直重複 1 次
  return texture; // 回傳製作完成的黑白斜條紋貼圖
} // 結束 createStripeTexture 函式

function createPlatform(scene, x, z, width, depth, stripeTex, topColor = 0x9ccc65) { // 定義建立方形浮島平台的函式
  const height = 1.6; // 設定平台的厚度（高度）為 1.6 單位
  const geometry = new THREE.BoxGeometry(width, height, depth); // 建立方塊幾何體作為平台主體

  const topMat = new THREE.MeshStandardMaterial({ color: topColor, roughness: 0.85 }); // 建立草地頂面材質
  const bottomMat = new THREE.MeshStandardMaterial({ color: 0x6d4c41, roughness: 0.9 }); // 建立暖褐色底面材質
  const sideMat = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.55 }); // 建立黑白斜條紋側面材質

  const materials = [ // 依照 BoxGeometry 的六個面順序配置材質陣列
    sideMat, // 右側面（+X）
    sideMat, // 左側面（-X）
    topMat, // 頂面（+Y）
    bottomMat, // 底面（-Y）
    sideMat, // 前側面（+Z）
    sideMat // 後側面（-Z）
  ]; // 結束材質陣列定義

  const mesh = new THREE.Mesh(geometry, materials); // 結合幾何體與多面材質建立網格物件
  mesh.position.set(x, 0, z); // 設定平台在場景中的 X 與 Z 座標
  mesh.receiveShadow = true; // 設定平台表面可以接收陰影
  mesh.castShadow = true; // 設定平台本身也會向水面投射陰影
  scene.add(mesh); // 將平台網格加入 3D 場景中
  return mesh; // 回傳平台網格物件（供射線點擊偵測使用）
} // 結束 createPlatform 函式

function createBridge(scene, startX, startZ, endX, endZ) { // 定義建立連接兩平台的黃色欄杆橋樑函式
  const bridgeGroup = new THREE.Group(); // 建立橋樑群組
  const dx = endX - startX; // 計算起點到終點的 X 軸距離差
  const dz = endZ - startZ; // 計算起點到終點的 Z 軸距離差
  const length = Math.hypot(dx, dz); // 計算橋樑的總長度
  const angle = Math.atan2(dx, dz); // 計算橋樑在水平面上的旋轉角度
  const bridgeWidth = 2.6; // 設定橋樑寬度為 2.6 單位

  const deckGeo = new THREE.BoxGeometry(bridgeWidth, 0.25, length); // 建立橋面木板的方塊幾何體
  const deckMat = new THREE.MeshStandardMaterial({ color: 0xffe0b2, roughness: 0.75 }); // 建立溫暖奶油木色橋面材質
  const deck = new THREE.Mesh(deckGeo, deckMat); // 建立橋面網格物件
  deck.position.y = 0.85; // 將橋面高度對齊平台頂部表面（Y = 0.8）
  deck.receiveShadow = true; // 讓橋面可以接收陰影
  deck.castShadow = true; // 讓橋面可以投射陰影
  bridgeGroup.add(deck); // 將橋面加入橋樑群組中

  const railMat = new THREE.MeshStandardMaterial({ color: 0xffca28, roughness: 0.35 }); // 建立亮金黃色欄杆材質
  const railHeight = 0.85; // 設定欄杆高度為 0.85 單位
  const postCount = Math.max(2, Math.floor(length / 1.2) + 1); // 根據橋長自動計算立柱數量

  [-bridgeWidth / 2 + 0.15, bridgeWidth / 2 - 0.15].forEach(offsetX => { // 分別在橋樑左右兩側建立欄杆
    const topBarGeo = new THREE.BoxGeometry(0.14, 0.14, length); // 建立頂部橫向扶手幾何體
    const topBar = new THREE.Mesh(topBarGeo, railMat); // 建立頂部橫向扶手網格
    topBar.position.set(offsetX, 0.85 + railHeight, 0); // 設定扶手在橋面上的相對位置
    topBar.castShadow = true; // 設定扶手投射陰影
    bridgeGroup.add(topBar); // 將扶手加入橋樑群組

    for (let i = 0; i < postCount; i++) { // 沿著橋樑長度建立垂直欄杆立柱
      const zPos = -length / 2 + (length / (postCount - 1)) * i; // 計算每根立柱在橋上的 Z 軸座標
      const postGeo = new THREE.BoxGeometry(0.12, railHeight, 0.12); // 建立垂直立柱幾何體
      const post = new THREE.Mesh(postGeo, railMat); // 建立垂直立柱網格
      post.position.set(offsetX, 0.85 + railHeight / 2, zPos); // 設定立柱位置
      post.castShadow = true; // 設定立柱投射陰影
      bridgeGroup.add(post); // 將立柱加入橋樑群組
    } // 結束立柱建立迴圈
  }); // 結束左右兩側欄杆迴圈

  bridgeGroup.position.set((startX + endX) / 2, 0, (startZ + endZ) / 2); // 將橋樑群組移動到起終點中點
  bridgeGroup.rotation.y = angle; // 旋轉橋樑群組使其精準對齊兩座平台
  scene.add(bridgeGroup); // 將整座橋樑加入場景中
  return deck; // 回傳橋面網格供射線點擊偵測使用
} // 結束 createBridge 函式

function createTree(scene, x, z, colorPalette) { // 定義建立多彩低多邊形樹木的函式
  const treeGroup = new THREE.Group(); // 建立樹木群組

  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.35, 1.8, 7); // 建立 7 邊形低多邊形圓柱樹幹
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x795548, roughness: 0.85, flatShading: true }); // 建立暖棕色樹幹材質
  const trunk = new THREE.Mesh(trunkGeo, trunkMat); // 建立樹幹網格物件
  trunk.position.y = 0.9; // 將樹幹底部對齊地面
  trunk.castShadow = true; // 設定樹幹投射陰影
  trunk.receiveShadow = true; // 設定樹幹接收陰影
  treeGroup.add(trunk); // 將樹幹加入樹木群組

  const crownConfigs = [ // 定義三顆大小不同、位置錯落的多面體樹冠參數
    { radius: 1.15, x: 0.0, y: 2.3, z: 0.0, color: colorPalette[0] }, // 主樹冠
    { radius: 0.85, x: 0.55, y: 2.8, z: 0.3, color: colorPalette[1] }, // 側樹冠
    { radius: 0.65, x: -0.45, y: 3.1, z: -0.25, color: colorPalette[2] } // 頂樹冠
  ]; // 結束樹冠參數設定

  crownConfigs.forEach(cfg => { // 逐一建立三顆低多邊形多面體球樹冠
    const crownGeo = new THREE.IcosahedronGeometry(cfg.radius, 0); // 建立正二十面體低多邊形球體
    const crownMat = new THREE.MeshStandardMaterial({ // 建立樹冠標準材質
      color: cfg.color, // 套用繽紛色彩
      roughness: 0.7, // 設定表面粗糙度
      flatShading: true // 開啟平面著色凸顯低多邊形切面
    }); // 結束樹冠材質設定
    const crown = new THREE.Mesh(crownGeo, crownMat); // 建立單顆樹冠網格
    crown.position.set(cfg.x, cfg.y, cfg.z); // 設定樹冠相對座標
    crown.rotation.set(Math.random() * 3, Math.random() * 3, 0); // 隨機旋轉角度
    crown.castShadow = true; // 設定樹冠投射陰影
    crown.receiveShadow = true; // 設定樹冠接收陰影
    treeGroup.add(crown); // 將樹冠加入樹木群組
  }); // 結束樹冠建立迴圈

  treeGroup.position.set(x, 0.8, z); // 將整棵樹放置在平台表面（Y = 0.8）
  scene.add(treeGroup); // 將樹木群組加入場景
} // 結束 createTree 函式

function createBench(scene, x, z, rotationY = 0, benchColor = 0xff8a65) { // 定義建立繽紛公園長椅的函式
  const benchGroup = new THREE.Group(); // 建立長椅群組
  const woodMat = new THREE.MeshStandardMaterial({ color: benchColor, roughness: 0.65 }); // 建立彩色椅板材質
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x37474f, roughness: 0.5 }); // 建立深鐵灰椅腳材質

  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.55), woodMat); // 建立長椅坐墊
  seat.position.set(0, 0.45, 0); // 設定坐墊高度
  seat.castShadow = true; // 設定坐墊投射陰影
  seat.receiveShadow = true; // 設定坐墊接收陰影
  benchGroup.add(seat); // 將坐墊加入群組

  const backrest = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 0.1), woodMat); // 建立長椅靠背
  backrest.position.set(0, 0.75, -0.22); // 設定靠背位置
  backrest.rotation.x = -0.15; // 讓靠背微微後傾
  backrest.castShadow = true; // 設定靠背投射陰影
  benchGroup.add(backrest); // 將靠背加入群組

  [-0.65, 0.65].forEach(legX => { // 建立左右兩側椅腳
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.45, 0.5), metalMat); // 建立椅腳方塊
    leg.position.set(legX, 0.225, 0); // 設定椅腳位置
    leg.castShadow = true; // 設定椅腳投射陰影
    benchGroup.add(leg); // 將椅腳加入群組
  }); // 結束椅腳建立迴圈

  benchGroup.position.set(x, 0.8, z); // 將長椅放置在平台表面
  benchGroup.rotation.y = rotationY; // 設定長椅朝向角度
  scene.add(benchGroup); // 將長椅加入場景
} // 結束 createBench 函式

function createStreetLamp(scene, x, z) { // 定義建立低多邊形路燈的函式
  const lampGroup = new THREE.Group(); // 建立路燈群組
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x37474f, roughness: 0.4 }); // 建立金屬燈柱材質

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 0.3, 6), poleMat); // 建立六角柱底座
  base.position.y = 0.15; // 設定底座高度
  base.castShadow = true; // 設定底座投射陰影
  lampGroup.add(base); // 將底座加入群組

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.2, 6), poleMat); // 建立六角柱燈桿
  pole.position.y = 1.6; // 設定燈桿中心高度
  pole.castShadow = true; // 設定燈桿投射陰影
  lampGroup.add(pole); // 將燈桿加入群組

  const bulbGeo = new THREE.IcosahedronGeometry(0.28, 0); // 建立低多邊形多面體燈泡球
  const bulbMat = new THREE.MeshStandardMaterial({ // 建立發光燈泡材質
    color: 0xfff9c4, // 暖白黃色
    emissive: 0xffd54f, // 自發光暖黃色
    emissiveIntensity: 0.9, // 自發光強度
    flatShading: true // 平面著色
  }); // 結束燈泡材質設定
  const bulb = new THREE.Mesh(bulbGeo, bulbMat); // 建立燈泡網格
  bulb.position.y = 3.3; // 將燈泡放置在燈桿頂端
  lampGroup.add(bulb); // 將燈泡加入群組

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.38, 0.25, 6), poleMat); // 建立燈罩頂蓋
  cap.position.y = 3.55; // 將燈罩頂蓋放在燈泡上方
  cap.castShadow = true; // 設定燈罩頂蓋投射陰影
  lampGroup.add(cap); // 將燈罩頂蓋加入群組

  lampGroup.position.set(x, 0.8, z); // 將路燈放置在平台表面
  scene.add(lampGroup); // 將路燈加入場景
} // 結束 createStreetLamp 函式

function createPet(petColor = 0xffb74d) { // 定義建立跟隨小寵物的函式（球當頭、膠囊當身體）
  const petGroup = new THREE.Group(); // 建立寵物主群組
  const bodyMat = new THREE.MeshStandardMaterial({ color: petColor, roughness: 0.6, flatShading: true }); // 建立寵物毛色材質
  const earMat = new THREE.MeshStandardMaterial({ color: 0x6d4c41, roughness: 0.7, flatShading: true }); // 建立深棕色小耳朵材質

  const petBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.18, 4, 8), bodyMat); // 建立橫躺的膠囊幾何體作為寵物身體
  petBody.rotation.x = Math.PI / 2; // 旋轉 90 度使其水平
  petBody.position.set(0, 0.16, 0); // 設定寵物身體離地高度
  petBody.castShadow = true; // 設定寵物身體投射陰影
  petGroup.add(petBody); // 將身體加入寵物群組

  const petHead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), bodyMat); // 建立球體作為寵物圓滾滾的頭
  petHead.position.set(0, 0.28, 0.16); // 將寵物頭部放置在身體前上方
  petHead.castShadow = true; // 設定寵物頭部投射陰影
  petGroup.add(petHead); // 將頭部加入寵物群組

  [-0.08, 0.08].forEach(earX => { // 在寵物頭頂左右兩側建立小耳朵
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.07, 4, 6), earMat); // 使用迷你膠囊體製作小耳朵
    ear.position.set(earX, 0.39, 0.14); // 設定耳朵位置
    ear.rotation.z = earX > 0 ? -0.3 : 0.3; // 讓耳朵稍微向外傾斜
    petGroup.add(ear); // 將耳朵加入寵物群組
  }); // 結束左右耳朵建立迴圈

  return petGroup; // 回傳製作完成的寵物 3D 群組
} // 結束 createPet 函式

function createNicknameSprite(nicknameText) { // 定義建立角色頭頂 3D 浮動暱稱名牌的函式
  const canvas = document.createElement('canvas'); // 建立離屏 Canvas 畫布繪製文字
  canvas.width = 256; // 設定畫布寬度為 256 像素
  canvas.height = 64; // 設定畫布高度為 64 像素
  const ctx = canvas.getContext('2d'); // 取得 2D 繪圖環境

  ctx.fillStyle = 'rgba(38, 50, 56, 0.78)'; // 設定深色半透明圓角膠囊底色
  ctx.beginPath(); // 開始繪製圓角矩形路徑
  ctx.roundRect(16, 8, 224, 48, 24); // 繪製圓角半徑 24 的膠囊外框
  ctx.fill(); // 填滿背景色

  ctx.strokeStyle = '#ffca28'; // 設定金黃色外框描邊
  ctx.lineWidth = 3; // 設定邊框寬度為 3 像素
  ctx.stroke(); // 繪製邊框

  ctx.fillStyle = '#ffffff'; // 設定文字顏色為純白色
  ctx.font = 'bold 26px sans-serif'; // 設定粗體字型與大小
  ctx.textAlign = 'center'; // 設定文字水平置中對齊
  ctx.textBaseline = 'middle'; // 設定文字垂直置中對齊
  const displayStr = nicknameText && nicknameText.trim() !== '' ? nicknameText.trim() : '冒險玩家'; // 若未輸入則顯示預設暱稱
  ctx.fillText(displayStr, 128, 33); // 在畫布正中央繪製玩家暱稱文字

  const texture = new THREE.CanvasTexture(canvas); // 將 Canvas 轉換為 Three.js 紋理貼圖
  const spriteMat = new THREE.SpriteMaterial({ map: texture, transparent: true }); // 建立永遠朝向攝影機的精靈材質
  const sprite = new THREE.Sprite(spriteMat); // 建立 3D 精靈物件
  sprite.scale.set(1.6, 0.4, 1); // 設定名牌在 3D 空間中的寬高比例
  return sprite; // 回傳暱稱精靈物件
} // 結束 createNicknameSprite 函式

function createCharacterModel(options = {}) { // 定義建立 1:1.5 頭身比膠囊角色模型的獨立函式
  const { // 解構讀取角色客製化外觀設定參數
    shirtColor = 0xff7043, // 上衣顏色
    hairColor = 0x4e342e, // 頭髮顏色
    hasHat = false, // 是否戴帽子
    hatColor = 0xffca28, // 帽子顏色
    hasBackpack = false, // 是否背背包
    backpackColor = 0x26a69a, // 背包顏色
    hasPet = false, // 是否帶寵物
    petColor = 0xffe082, // 寵物毛色
    isCyclist = false, // 是否騎腳踏車
    bikeColor = 0xec407a, // 腳踏車顏色
    nickname = '' // 玩家暱稱
  } = options; // 結束參數解構

  const rootGroup = new THREE.Group(); // 建立包含「角色本體」與「跟隨寵物」的總群組
  const charGroup = new THREE.Group(); // 建立角色身體主群組
  rootGroup.add(charGroup); // 將角色主群組加入總群組

  // 嚴格設定頭身比例為 1 : 1.5
  const headRadius = 0.24; // 球體頭部半徑 0.24（頭部直徑 = 0.48 單位，比例為「1」）
  const bodyTotalHeight = headRadius * 2 * 1.5; // 身體總高度 = 0.72 單位（比例為「1.5」）

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffccbc, roughness: 0.6 }); // 建立暖膚色材質
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.65 }); // 建立上衣顏色材質
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x37474f, roughness: 0.75 }); // 建立深藍灰色褲子材質
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.8 }); // 建立頭髮顏色材質

  // 1. 建立下半身膠囊腿部與「髖關節群組」
  const legGeo = new THREE.CapsuleGeometry(0.065, 0.23, 4, 8); // 建立膠囊腿部幾何體

  const leftHipJoint = new THREE.Group(); // 建立左腿髖關節旋轉群組
  leftHipJoint.position.set(-0.1, 0.36, 0); // 定位在左大腿根部
  const leftLegMesh = new THREE.Mesh(legGeo, pantsMat); // 建立左腿膠囊網格
  leftLegMesh.position.y = -0.18; // 往下偏移半個腿長使關節軸心在頂端
  leftLegMesh.castShadow = true; // 設定左腿投射陰影
  leftHipJoint.add(leftLegMesh); // 綁定到左髖關節群組
  charGroup.add(leftHipJoint); // 加入角色主群組

  const rightHipJoint = new THREE.Group(); // 建立右腿髖關節旋轉群組
  rightHipJoint.position.set(0.1, 0.36, 0); // 定位在右大腿根部
  const rightLegMesh = new THREE.Mesh(legGeo, pantsMat); // 建立右腿膠囊網格
  rightLegMesh.position.y = -0.18; // 往下偏移半個腿長使關節軸心在頂端
  rightLegMesh.castShadow = true; // 設定右腿投射陰影
  rightHipJoint.add(rightLegMesh); // 綁定到右髖關節群組
  charGroup.add(rightHipJoint); // 加入角色主群組

  // 2. 建立上半身膠囊軀幹
  const torsoGeo = new THREE.CapsuleGeometry(0.16, 0.08, 6, 12); // 建立圓潤的膠囊軀幹幾何體
  const torsoMesh = new THREE.Mesh(torsoGeo, shirtMat); // 建立軀幹網格
  torsoMesh.position.set(0, 0.52, 0); // 設定軀幹中心高度（頂端落在 0.72 處）
  torsoMesh.castShadow = true; // 設定軀幹投射陰影
  charGroup.add(torsoMesh); // 加入角色主群組

  // 3. 建立左右膠囊手臂與「肩關節群組」
  const armGeo = new THREE.CapsuleGeometry(0.055, 0.22, 4, 8); // 建立膠囊手臂幾何體

  const leftShoulderJoint = new THREE.Group(); // 建立左手肩關節旋轉群組
  leftShoulderJoint.position.set(-0.21, 0.65, 0); // 定位在左肩膀高度
  const leftArmMesh = new THREE.Mesh(armGeo, shirtMat); // 建立左手膠囊網格
  leftArmMesh.position.y = -0.14; // 往下偏移使軸心落在肩膀處
  leftArmMesh.castShadow = true; // 設定左手投射陰影
  leftShoulderJoint.add(leftArmMesh); // 綁定到左肩關節群組
  charGroup.add(leftShoulderJoint); // 加入角色主群組

  const rightShoulderJoint = new THREE.Group(); // 建立右手肩關節旋轉群組
  rightShoulderJoint.position.set(0.21, 0.65, 0); // 定位在右肩膀高度
  const rightArmMesh = new THREE.Mesh(armGeo, shirtMat); // 建立右手膠囊網格
  rightArmMesh.position.y = -0.14; // 往下偏移使軸心落在肩膀處
  rightArmMesh.castShadow = true; // 設定右手投射陰影
  rightShoulderJoint.add(rightArmMesh); // 綁定到右肩關節群組
  charGroup.add(rightShoulderJoint); // 加入角色主群組

  // 4. 建立球形頭部與頭髮
  const headCenterY = bodyTotalHeight + headRadius; // 計算球體頭部中心 Y 座標（0.96）
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(headRadius, 16, 14), skinMat); // 建立球體頭部網格
  headMesh.position.set(0, headCenterY, 0); // 設定頭部座標
  headMesh.castShadow = true; // 設定頭部投射陰影
  charGroup.add(headMesh); // 加入角色主群組

  const hairGeo = new THREE.SphereGeometry(headRadius * 1.05, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.58); // 建立球冠頭髮幾何體
  const hairMesh = new THREE.Mesh(hairGeo, hairMat); // 建立頭髮網格
  hairMesh.position.set(0, headCenterY + 0.01, -0.02); // 微微後移露出可愛額頭
  hairMesh.rotation.x = -0.25; // 向後傾斜
  hairMesh.castShadow = true; // 設定頭髮投射陰影
  charGroup.add(hairMesh); // 加入角色主群組

  // 5. 選配：帽子
  if (hasHat) { // 若勾選戴帽子
    const hatMat = new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.5 }); // 建立帽子材質
    const hatGroup = new THREE.Group(); // 建立帽子群組
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 16), hatMat); // 建立圓盤帽簷
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.16, 16), hatMat); // 建立圓柱帽冠
    crown.position.y = 0.09; // 將帽冠放在帽簷上方
    brim.castShadow = true; // 設定帽簷陰影
    crown.castShadow = true; // 設定帽冠陰影
    hatGroup.add(brim, crown); // 加入帽子群組
    hatGroup.position.set(0, headCenterY + headRadius * 0.85, -0.02); // 戴在頭頂
    hatGroup.rotation.x = -0.15; // 俏皮微傾角度
    charGroup.add(hatGroup); // 加入角色主群組
  } // 結束帽子建立

  // 6. 選配：背包
  if (hasBackpack) { // 若勾選背背包
    const packMat = new THREE.MeshStandardMaterial({ color: backpackColor, roughness: 0.6 }); // 建立背包材質
    const backpack = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.14, 4, 8), packMat); // 建立圓潤膠囊背包
    backpack.position.set(0, 0.54, -0.18); // 貼合在軀幹正後方
    backpack.castShadow = true; // 設定背包投射陰影
    charGroup.add(backpack); // 加入角色主群組
  } // 結束背包建立

  // 7. 選配：腳踏車
  let frontWheel = null; // 宣告前輪變數
  let rearWheel = null; // 宣告後輪變數
  if (isCyclist) { // 若設定為騎腳踏車
    charGroup.position.y = 0.38; // 抬高角色坐在車座上
    leftShoulderJoint.rotation.x = -0.75; // 左手前伸握車把
    rightShoulderJoint.rotation.x = -0.75; // 右手前伸握車把

    const bikeMat = new THREE.MeshStandardMaterial({ color: bikeColor, roughness: 0.4 }); // 車架材質
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x263238, roughness: 0.8 }); // 輪胎材質
    const wheelGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.09, 12); // 輪子圓柱幾何體
    wheelGeo.rotateZ(Math.PI / 2); // 旋轉 90 度立起

    frontWheel = new THREE.Mesh(wheelGeo, wheelMat); // 前輪
    frontWheel.position.set(0, 0.3, 0.62); // 前輪位置
    frontWheel.castShadow = true; // 前輪陰影
    rootGroup.add(frontWheel); // 加入總群組

    rearWheel = new THREE.Mesh(wheelGeo, wheelMat); // 後輪
    rearWheel.position.set(0, 0.3, -0.62); // 後輪位置
    rearWheel.castShadow = true; // 後輪陰影
    rootGroup.add(rearWheel); // 加入總群組

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 1.24), bikeMat); // 車架橫桿
    frame.position.set(0, 0.52, 0); // 車架高度
    frame.castShadow = true; // 車架陰影
    rootGroup.add(frame); // 加入總群組

    const handleBar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.07, 0.07), bikeMat); // 車把橫桿
    handleBar.position.set(0, 0.92, 0.52); // 車把位置
    handleBar.castShadow = true; // 車把陰影
    rootGroup.add(handleBar); // 加入總群組
  } // 結束腳踏車建立

  // 8. 選配：跟隨寵物
  let petMesh = null; // 宣告寵物變數
  if (hasPet) { // 若勾選帶寵物
    petMesh = createPet(petColor); // 建立小寵物
    petMesh.position.set(0.55, 0, -0.15); // 跟隨在角色右後方
    rootGroup.add(petMesh); // 加入總群組
  } // 結束寵物建立

  // 9. 選配：玩家頭頂浮動暱稱名牌
  if (nickname !== null && nickname !== undefined && nickname !== false) { // 若有啟用玩家名牌
    const nameSprite = createNicknameSprite(nickname); // 建立暱稱精靈圖
    nameSprite.position.set(0, headCenterY + headRadius + (hasHat ? 0.45 : 0.32), 0); // 懸浮在頭頂或帽子上方
    charGroup.add(nameSprite); // 加入角色主群組隨角色一起移動
  } // 結束暱稱名牌建立

  return { // 回傳完整的角色模型結構與關節參考
    rootGroup, // 總群組
    charGroup, // 角色身體群組
    leftHipJoint, // 左髖關節
    rightHipJoint, // 右髖關節
    leftShoulderJoint, // 左肩關節
    rightShoulderJoint, // 右肩關節
    frontWheel, // 前輪
    rearWheel, // 後輪
    petMesh // 寵物群組
  }; // 結束模型物件回傳
} // 結束 createCharacterModel 函式

function createTraveler(scene, waypoints, speed, options = {}) { // 定義建立自動巡邏 NPC 路人的函式
  const model = createCharacterModel(options); // 呼叫共用函式建立 1:1.5 膠囊角色模型
  model.rootGroup.position.set(waypoints[0].x, 0.8, waypoints[0].z); // 將 NPC 放置在路徑起點並貼齊平台表面
  scene.add(model.rootGroup); // 加入 3D 場景

  return { // 回傳 NPC 狀態物件
    ...model, // 展開包含關節群組與寵物在內的所有模型屬性
    group: model.rootGroup, // 統一別名方便更新位置
    waypoints: waypoints, // 移動路徑節點陣列
    currentIndex: 0, // 目前路徑節點索引
    direction: 1, // 移動方向
    speed: speed, // 移動速度
    isCyclist: !!options.isCyclist, // 是否騎車
    animTime: Math.random() * 10 // 隨機動畫起始相位
  }; // 結束 NPC 物件回傳
} // 結束 createTraveler 函式

function createPlayerController(scene) { // 定義建立「玩家可操控角色＋點擊目的地光圈」的函式
  const defaultOptions = { // 設定玩家預設外觀參數
    nickname: '小探險家', // 預設玩家暱稱
    shirtColor: '#ff5252', // 預設上衣顏色（草莓紅）
    hairColor: '#3e2723', // 預設頭髮顏色（深棕）
    hasHat: true, // 預設戴帽子
    hatColor: '#ffca28', // 帽子顏色（向日葵黃）
    hasBackpack: true, // 預設背背包
    backpackColor: '#26a69a', // 背包顏色（薄荷綠）
    hasPet: true, // 預設帶寵物
    petColor: '#ffe082', // 寵物毛色（奶油黃）
    isCyclist: false // 玩家預設為步行模式
  }; // 結束預設參數

  const playerState = { // 建立玩家狀態管理物件
    scene: scene, // 保存場景參考
    options: { ...defaultOptions }, // 目前套用的外觀設定
    model: null, // 存放目前的 3D 角色模型物件
    position: new THREE.Vector3(-11, 0.8, 5.5), // 玩家目前座標（初始站在平台 1 中央偏前）
    rotationY: 0, // 玩家目前的面朝角度
    pathQueue: [], // 存放玩家點擊目的地後的尋路路徑點佇列
    speed: 3.4, // 玩家移動速度
    animTime: 0, // 玩家走路擺動動畫計時器
    markerMesh: null // 點擊地面時顯示的發光目標圓環
  }; // 結束 playerState 初始化

  // 建立點擊目的地時出現在地面上的發光目標圓環
  const ringGeo = new THREE.RingGeometry(0.25, 0.42, 24); // 建立圓環幾何體
  ringGeo.rotateX(-Math.PI / 2); // 水平放倒貼齊地面
  const ringMat = new THREE.MeshBasicMaterial({ // 建立發光基本材質
    color: 0xffeb3b, // 亮黃色光環
    side: THREE.DoubleSide, // 雙面可見
    transparent: true, // 開啟透明度
    opacity: 0.85 // 設定微透明感
  }); // 結束光環材質設定
  playerState.markerMesh = new THREE.Mesh(ringGeo, ringMat); // 建立光環網格
  playerState.markerMesh.visible = false; // 初始尚未點擊時先隱藏
  scene.add(playerState.markerMesh); // 將光環加入場景

  playerState.rebuildModel = function(newOptions = {}) { // 定義即時更新玩家外觀或暱稱的方法
    this.options = { ...this.options, ...newOptions }; // 合併新的外觀或暱稱設定
    if (this.model && this.model.rootGroup) { // 若場上已經有舊的玩家模型
      this.scene.remove(this.model.rootGroup); // 先從場景中移除舊模型
    } // 結束舊模型移除判斷
    this.model = createCharacterModel(this.options); // 根據最新設定重新建構 1:1.5 膠囊角色與暱稱名牌
    this.model.rootGroup.position.copy(this.position); // 保持在原本站立的座標位置
    this.model.rootGroup.rotation.y = this.rotationY; // 保持原本面朝的方向
    this.scene.add(this.model.rootGroup); // 將新模型加入 3D 場景中
  }; // 結束 rebuildModel 方法

  playerState.rebuildModel(); // 初次建立玩家角色模型
  return playerState; // 回傳玩家控制器物件
} // 結束 createPlayerController 函式

function createStampSpots(scene) { // 定義建立地圖上 5 個集章點（含 3D 橘色地面圓圈與地點資料）的函式
  const spotsData = [ // 定義 5 個集章點的編號、名稱、座標與地點介紹說明
    { // 集章點 1（位於平台 1 左上櫻花樹旁）
      id: 1, // 編號 1
      name: '櫻花許願角', // 地點名稱
      x: -13.2, // X 座標
      z: 2.2, // Z 座標
      description: '微風吹過粉嫩低多邊形櫻花樹梢，在長椅旁許下環島冒險的第一個心願吧！' // 地點介紹說明
    }, // 結束集章點 1
    { // 集章點 2（位於平台 1 東側橋頭路燈旁）
      id: 2, // 編號 2
      name: '金黃橋頭驛站', // 地點名稱
      x: -7.2, // X 座標
      z: 3.8, // Z 座標
      description: '連接西島與中央島的黃色欄杆木橋起點，溫暖路燈為每位旅人指引方向。' // 地點介紹說明
    }, // 結束集章點 2
    { // 集章點 3（位於平台 2 南側天空藍長椅旁）
      id: 3, // 編號 3
      name: '薰衣草觀景台', // 地點名稱
      x: 2.2, // X 座標
      z: 7.0, // Z 座標
      description: '坐在天空藍長椅上吹海風，身旁盛開著夢幻薰衣草紫與蜜桃橘低多邊形樹叢。' // 地點介紹說明
    }, // 結束集章點 3
    { // 集章點 4（位於平台 2 北側第二座橋口）
      id: 4, // 編號 4
      name: '雙橋交匯廣場', // 地點名稱
      x: 2.8, // X 座標
      z: -0.6, // Z 座標
      description: '三座浮島的交通樞紐中心，常能遇見騎著繽紛腳踏車穿梭的島民。' // 地點介紹說明
    }, // 結束集章點 4
    { // 集章點 5（位於平台 3 北端香芋紫長椅前）
      id: 5, // 編號 5
      name: '薄荷秘境花園', // 地點名稱
      x: 3.0, // X 座標
      z: -11.5, // Z 座標
      description: '最北端寧靜的薄荷綠與金黃樹林花園，是環島集章旅程的終點秘境！' // 地點介紹說明
    } // 結束集章點 5
  ]; // 結束 5 個集章點資料設定

  const radius = 0.85; // 設定地面集章圓圈的半徑為 0.85 單位

  return spotsData.map(data => { // 為每個集章點建立 3D 地面圓圈與外框並回傳完整物件陣列
    const spotGroup = new THREE.Group(); // 建立單一集章點的 3D 群組

    // 建立內圈半透明圓盤（未蓋章為橘色，蓋章後變為綠色）
    const discGeo = new THREE.CircleGeometry(radius, 32); // 建立 32 邊形圓盤幾何體
    discGeo.rotateX(-Math.PI / 2); // 水平放倒貼齊地面
    const discMat = new THREE.MeshBasicMaterial({ // 建立基本發光材質（不受陰影影響保持鮮豔）
      color: 0xff9800, // 初始設定為亮橘色（#ff9800）
      transparent: true, // 開啟透明度
      opacity: 0.45, // 設定 45% 半透明讓草地紋理隱約透出
      side: THREE.DoubleSide // 雙面可見
    }); // 結束圓盤材質設定
    const discMesh = new THREE.Mesh(discGeo, discMat); // 建立內圈圓盤網格
    spotGroup.add(discMesh); // 加入集章點群組

    // 建立外圈實心圓環邊框（強化視覺辨識度）
    const borderGeo = new THREE.RingGeometry(radius - 0.08, radius + 0.04, 32); // 建立外框圓環幾何體
    borderGeo.rotateX(-Math.PI / 2); // 水平放倒貼齊地面
    const borderMat = new THREE.MeshBasicMaterial({ // 建立外框材質
      color: 0xf57c00, // 初始設定為深橘色外框（#f57c00）
      side: THREE.DoubleSide // 雙面可見
    }); // 結束外框材質設定
    const borderMesh = new THREE.Mesh(borderGeo, borderMat); // 建立外框圓環網格
    borderMesh.position.y = 0.005; // 稍微抬高 0.005 避免與內圈產生 Z-fighting 閃爍
    spotGroup.add(borderMesh); // 加入集章點群組

    spotGroup.position.set(data.x, 0.815, data.z); // 將整個集章圓圈貼齊平台頂部表面（Y = 0.815）
    scene.add(spotGroup); // 加入 3D 場景中

    return { // 回傳集章點完整狀態物件
      ...data, // 包含 id、name、x、z、description
      radius: radius, // 觸發蓋章的半徑範圍
      stamped: false, // 是否已經蓋章（初始為 false）
      group: spotGroup, // 3D 群組
      discMat: discMat, // 內圈材質（蓋章後改為綠色）
      borderMat: borderMat, // 外框材質（蓋章後改為深綠色）
      screenPos: { x: 0, y: 0, visible: false, box: null } // 儲存投影到 2D 畫布上的膠囊標籤螢幕座標與點擊碰撞框
    }; // 結束物件回傳
  }); // 結束 map 迴圈
} // 結束 createStampSpots 函式

function checkStampCollection(player, stampSpots, onSpotEntered) { // 定義檢查玩家是否走進集章圓圈並執行蓋章的函式
  if (!player || !stampSpots) return; // 安全檢查

  stampSpots.forEach(spot => { // 逐一檢查 5 個集章點
    const dist = Math.hypot(player.position.x - spot.x, player.position.z - spot.z); // 計算玩家與集章點中心的水平距離
    if (dist <= spot.radius) { // 如果玩家走進橘色圓圈範圍內（距離小於等於半徑）
      if (!spot.stamped) { // 如果這個集章點尚未蓋過章
        spot.stamped = true; // 標記為已蓋章
        spot.discMat.color.setHex(0x4caf50); // 將地面內圈圓盤顏色從橘色轉為鮮綠色（#4caf50）
        spot.borderMat.color.setHex(0x2e7d32); // 將地面外框圓環顏色轉為深綠色（#2e7d32）
      } // 結束首次蓋章變色判斷
      if (typeof onSpotEntered === 'function') { // 若有傳入進入集章點的回呼函式
        onSpotEntered(spot); // 通知 sketch.js 更新下方地點介紹說明卡片與左上角進度
      } // 結束回呼通知
    } // 結束進入圓圈範圍判斷
  }); // 結束所有集章點檢查迴圈
} // 結束 checkStampCollection 函式

function getPlatformId(x, z) { // 定義輔助函式：根據 XZ 座標判斷目前位於哪一座浮島平台（1、2 或 3）
  if (x < -4.0) return 1; // X 小於 -4.0 屬於左側的平台 1
  if (z > -3.0) return 2; // 否則若 Z 大於 -3.0 屬於右前方的平台 2
  return 3; // 其餘屬於右後方的平台 3
} // 結束 getPlatformId 函式

function setPlayerDestination(player, targetX, targetZ) { // 定義設定玩家目的地並自動規劃過橋路徑的函式
  const startX = player.position.x; // 取得玩家目前 X 座標
  const startZ = player.position.z; // 取得玩家目前 Z 座標
  const startPlat = getPlatformId(startX, startZ); // 判斷玩家目前所在的平台編號
  const endPlat = getPlatformId(targetX, targetZ); // 判斷目標所在的平台編號

  const route = []; // 宣告路徑節點陣列

  // 若起點與終點在不同平台，自動插入橋樑兩端的出入口節點，避免角色直接踩水穿過
  if (startPlat === 1 && endPlat === 2) { // 從平台 1 前往平台 2
    route.push({ x: -5.5, z: 4.0 }, { x: -2.5, z: 4.0 }); // 經過第一座橋
  } else if (startPlat === 2 && endPlat === 1) { // 從平台 2 前往平台 1
    route.push({ x: -2.5, z: 4.0 }, { x: -5.5, z: 4.0 }); // 反向經過第一座橋
  } else if (startPlat === 2 && endPlat === 3) { // 從平台 2 前往平台 3
    route.push({ x: 3.0, z: -1.5 }, { x: 3.0, z: -4.5 }); // 經過第二座橋
  } else if (startPlat === 3 && endPlat === 2) { // 從平台 3 前往平台 2
    route.push({ x: 3.0, z: -4.5 }, { x: 3.0, z: -1.5 }); // 反向經過第二座橋
  } else if (startPlat === 1 && endPlat === 3) { // 從平台 1 橫跨到平台 3
    route.push({ x: -5.5, z: 4.0 }, { x: -2.5, z: 4.0 }, { x: 3.0, z: 1.5 }, { x: 3.0, z: -1.5 }, { x: 3.0, z: -4.5 }); // 依序經過兩座橋
  } else if (startPlat === 3 && endPlat === 1) { // 從平台 3 橫跨回平台 1
    route.push({ x: 3.0, z: -4.5 }, { x: 3.0, z: -1.5 }, { x: 3.0, z: 1.5 }, { x: -2.5, z: 4.0 }, { x: -5.5, z: 4.0 }); // 依序反向經過兩座橋
  } // 結束跨平台橋樑路徑判斷

  route.push({ x: targetX, z: targetZ }); // 將最終目標地點加入路徑終點
  player.pathQueue = route; // 更新玩家的尋路佇列

  player.markerMesh.position.set(targetX, 0.82, targetZ); // 將目標光環移動到點擊的地面位置
  player.markerMesh.visible = true; // 顯示目標光環
} // 結束 setPlayerDestination 函式

function updatePlayer(player, deltaTime) { // 定義每幀更新玩家移動與手腳擺動動畫的函式
  if (!player || !player.model) return; // 安全檢查

  if (player.markerMesh.visible) { // 若目標光環正在顯示中
    const pulse = 1 + Math.sin(performance.now() * 0.008) * 0.15; // 計算呼吸縮放動畫比例
    player.markerMesh.scale.set(pulse, pulse, 1); // 讓地面光環產生輕微脈動效果
  } // 結束光環脈動更新

  if (player.pathQueue.length > 0) { // 若玩家還有尚未走完的路徑點
    const target = player.pathQueue[0]; // 取得下一個目標節點
    const dx = target.x - player.position.x; // 計算 X 軸距離差
    const dz = target.z - player.position.z; // 計算 Z 軸距離差
    const dist = Math.hypot(dx, dz); // 計算直線距離

    const targetAngle = Math.atan2(dx, dz); // 計算面向目標的 Y 軸角度
    player.rotationY = targetAngle; // 更新朝向角度
    player.model.rootGroup.rotation.y = targetAngle; // 旋轉角色模型面向前進方向

    const step = player.speed * deltaTime; // 計算這一幀前進距離

    if (dist <= step) { // 若已抵達當前路徑節點
      player.position.set(target.x, 0.8, target.z); // 精準對齊節點座標
      player.model.rootGroup.position.copy(player.position); // 同步模型位置
      player.pathQueue.shift(); // 從佇列移除已抵達的節點
      if (player.pathQueue.length === 0) { // 若全部路徑都已走完
        player.markerMesh.visible = false; // 隱藏地面目標光環
      } // 結束抵達終點判斷
    } else { // 若尚未抵達則繼續往前走
      player.position.x += (dx / dist) * step; // 推進 X 座標
      player.position.z += (dz / dist) * step; // 推進 Z 座標
      player.model.rootGroup.position.copy(player.position); // 同步模型位置
    } // 結束位置推進判斷

    // 播放手腳前後擺動與身體律動動畫
    player.animTime += deltaTime * 10; // 累加動畫時間
    const swingAngle = Math.sin(player.animTime) * 0.7; // 計算擺動角度
    player.model.leftHipJoint.rotation.x = swingAngle; // 左腿繞髖關節前後擺動
    player.model.rightHipJoint.rotation.x = -swingAngle; // 右腿繞髖關節反向擺動
    player.model.leftShoulderJoint.rotation.x = -swingAngle * 0.85; // 左手繞肩關節自然擺動
    player.model.rightShoulderJoint.rotation.x = swingAngle * 0.85; // 右手繞肩關節自然擺動
    player.model.charGroup.position.y = Math.abs(Math.sin(player.animTime)) * 0.05; // 身體上下輕微跳動

    if (player.model.petMesh) { // 若玩家有帶寵物
      player.model.petMesh.position.y = Math.abs(Math.sin(player.animTime * 1.4)) * 0.08; // 寵物跟著小跳步前進
    } // 結束寵物動畫
  } else { // 若玩家已停在原地（待機狀態）
    player.model.leftHipJoint.rotation.x *= 0.8; // 左腿漸漸回正
    player.model.rightHipJoint.rotation.x *= 0.8; // 右腿漸漸回正
    player.model.leftShoulderJoint.rotation.x *= 0.8; // 左手漸漸回正
    player.model.rightShoulderJoint.rotation.x *= 0.8; // 右手漸漸回正
    player.model.charGroup.position.y *= 0.8; // 身體高度歸零貼地
    if (player.model.petMesh) { // 若有帶寵物
      player.model.petMesh.position.y *= 0.8; // 寵物也安靜停下
    } // 結束寵物待機歸零
  } // 結束移動與待機狀態切換
} // 結束 updatePlayer 函式

function buildSceneContent(scene) { // 定義建構完整 3D 場景內容的主函式
  const waterGeo = new THREE.PlaneGeometry(300, 300); // 建立超大面積水面幾何體
  waterGeo.rotateX(-Math.PI / 2); // 水平放倒作為水面
  const waterMat = new THREE.MeshStandardMaterial({ // 建立淺藍色水面材質
    color: 0x80d8ff, // 清澈淺水藍
    roughness: 0.25, // 低粗糙度產生反光
    metalness: 0.08 // 微弱金屬光澤
  }); // 結束水面材質
  const waterMesh = new THREE.Mesh(waterGeo, waterMat); // 建立水面網格
  waterMesh.position.y = -0.2; // 營造平台漂浮感
  waterMesh.receiveShadow = true; // 接收陰影
  scene.add(waterMesh); // 加入場景

  const stripeTex = createStripeTexture(); // 產生黑白斜條紋貼圖
  const clickableGrounds = []; // 宣告陣列收集所有可點擊行走的平台與橋面網格

  // 建立 3 塊方形平台並加入可點擊清單
  clickableGrounds.push(createPlatform(scene, -11, 4, 11, 11, stripeTex, 0x9ccc65)); // 平台 1
  clickableGrounds.push(createPlatform(scene, 3, 4, 11, 11, stripeTex, 0x81c784)); // 平台 2
  clickableGrounds.push(createPlatform(scene, 3, -10, 11, 11, stripeTex, 0xaed581)); // 平台 3

  // 建立 2 座帶黃色欄杆的橋樑並將橋面加入可點擊清單
  clickableGrounds.push(createBridge(scene, -5.5, 4, -2.5, 4)); // 第一座橋
  clickableGrounds.push(createBridge(scene, 3, -1.5, 3, -4.5)); // 第二座橋

  // 定義多組繽紛馬卡龍樹冠色票
  const treePalettes = { // 多彩樹冠色票字典
    sakura: [0xf48fb1, 0xf8bbd0, 0xffcdd2], // 櫻花粉
    peach: [0xff8a65, 0xffab91, 0xffe0b2], // 蜜桃橘
    lavender: [0xb39ddb, 0xd1c4e9, 0xe1bee7], // 薰衣草紫
    golden: [0xffd54f, 0xfff176, 0xffe082], // 奶油金黃
    mintGreen: [0x4db6ac, 0x80cbc4, 0xa5d6a7], // 薄荷綠
    forestGreen: [0x66bb6a, 0x81c784, 0xc5e1a5] // 森林綠
  }; // 結束樹冠色票

  // 在 3 塊方形平台上放置色彩繽紛的低多邊形樹木
  createTree(scene, -14.2, 1.0, treePalettes.sakura); // 平台 1 櫻花粉樹
  createTree(scene, -13.5, 7.2, treePalettes.golden); // 平台 1 奶油金黃樹
  createTree(scene, -8.2, 7.5, treePalettes.forestGreen); // 平台 1 森林綠樹
  createTree(scene, 6.2, 7.2, treePalettes.lavender); // 平台 2 薰衣草紫樹
  createTree(scene, 6.5, 1.0, treePalettes.peach); // 平台 2 蜜桃橘樹
  createTree(scene, 0.0, -13.2, treePalettes.mintGreen); // 平台 3 薄荷綠樹
  createTree(scene, 6.2, -13.0, treePalettes.sakura); // 平台 3 櫻花粉樹
  createTree(scene, 6.4, -7.2, treePalettes.golden); // 平台 3 奶油金黃樹

  // 放置繽紛公園長椅
  createBench(scene, -11.0, 1.2, 0, 0xff8a65); // 平台 1 珊瑚橘長椅
  createBench(scene, 0.2, 7.2, Math.PI / 2, 0x4fc3f7); // 平台 2 天空藍長椅
  createBench(scene, 3.0, -13.2, 0, 0xba68c8); // 平台 3 香芋紫長椅

  // 放置低多邊形路燈
  createStreetLamp(scene, -7.2, 2.2); // 平台 1 橋口路燈
  createStreetLamp(scene, -1.2, 5.8); // 平台 2 西側橋口路燈
  createStreetLamp(scene, 1.2, -0.5); // 平台 2 北側橋口路燈
  createStreetLamp(scene, 4.8, -6.2); // 平台 3 橋口路燈

  // 建立 5 個集章點（地上橘色圓圈）
  const stampSpots = createStampSpots(scene); // 呼叫建立集章點函式

  // 建立原本的 NPC 騎單車與散步路人
  const travelers = []; // 宣告 NPC 陣列

  travelers.push(createTraveler(scene, [ // NPC 1：單車騎士
    { x: -13.0, z: 4.0 }, { x: -5.5, z: 4.0 }, { x: 3.0, z: 4.0 }, { x: 3.0, z: -4.5 }, { x: 3.0, z: -11.5 }
  ], 3.4, { shirtColor: 0x42a5f5, hairColor: 0x3e2723, hasHat: true, hatColor: 0xffca28, hasBackpack: true, isCyclist: true, bikeColor: 0xec407a }));

  travelers.push(createTraveler(scene, [ // NPC 2：第二位單車騎士
    { x: 5.5, z: 5.2 }, { x: 2.0, z: 4.6 }, { x: -6.0, z: 4.6 }, { x: -12.5, z: 5.5 }
  ], 3.0, { shirtColor: 0xff7043, hairColor: 0xffd54f, hasBackpack: true, backpackColor: 0x7e57c2, isCyclist: true, bikeColor: 0x29b6f6 }));

  travelers.push(createTraveler(scene, [ // NPC 3：帶小狗的散步路人
    { x: 1.8, z: 2.5 }, { x: 2.3, z: -1.5 }, { x: 2.3, z: -6.0 }, { x: 0.2, z: -9.5 }
  ], 1.4, { shirtColor: 0xab47bc, hairColor: 0x5d4037, hasBackpack: true, backpackColor: 0xf48fb1, hasPet: true, petColor: 0xffe082 }));

  // 建立玩家可客製化並點擊移動的角色
  const player = createPlayerController(scene); // 呼叫玩家控制器建構函式

  return { travelers, player, clickableGrounds, stampSpots }; // 回傳場景物件與 5 個集章點陣列給 sketch.js
} // 結束 buildSceneContent 函式

function updateTravelers(travelers, deltaTime) { // 定義更新所有 NPC 路人位置與動作的函式
  travelers.forEach(t => { // 逐一更新每一位 NPC
    const nextIndex = t.currentIndex + t.direction; // 計算下一個目標路徑點索引
    const target = t.waypoints[nextIndex]; // 取得目標路徑點
    if (!target) return; // 安全檢查

    const dx = target.x - t.group.position.x; // 計算 X 軸差值
    const dz = target.z - t.group.position.z; // 計算 Z 軸差值
    const dist = Math.hypot(dx, dz); // 計算直線距離

    t.group.rotation.y = Math.atan2(dx, dz); // 轉向目標前進方向
    const step = t.speed * deltaTime; // 計算這一幀前進距離

    if (dist <= step) { // 抵達節點
      t.group.position.set(target.x, 0.8, target.z); // 對齊節點
      t.currentIndex = nextIndex; // 更新索引
      if (t.currentIndex >= t.waypoints.length - 1) t.direction = -1; // 抵達終點折返
      else if (t.currentIndex <= 0) t.direction = 1; // 回到起點正向出發
    } else { // 繼續移動
      t.group.position.x += (dx / dist) * step; // 推進 X
      t.group.position.z += (dz / dist) * step; // 推進 Z
    } // 結束移動判斷

    t.animTime += deltaTime * (t.isCyclist ? 11 : 8); // 累加動畫時間

    if (t.isCyclist) { // 騎車動畫
      t.frontWheel.rotation.x += step * 3.2; // 前輪滾動
      t.rearWheel.rotation.x += step * 3.2; // 後輪滾動
      t.leftHipJoint.rotation.x = -0.5 + Math.sin(t.animTime) * 0.45; // 左腳踩踏
      t.rightHipJoint.rotation.x = -0.5 - Math.sin(t.animTime) * 0.45; // 右腳踩踏
    } else { // 走路動畫
      const swingAngle = Math.sin(t.animTime) * 0.65; // 擺動幅度
      t.leftHipJoint.rotation.x = swingAngle; // 左腿擺動
      t.rightHipJoint.rotation.x = -swingAngle; // 右腿擺動
      t.leftShoulderJoint.rotation.x = -swingAngle * 0.85; // 左手擺動
      t.rightShoulderJoint.rotation.x = swingAngle * 0.85; // 右手擺動
      t.charGroup.position.y = Math.abs(Math.sin(t.animTime)) * 0.05; // 身體律動
    } // 結束動作更新

    if (t.petMesh) { // 若 NPC 有帶寵物
      t.petMesh.position.y = Math.abs(Math.sin(t.animTime * 1.4)) * 0.08; // 寵物小跳步
    } // 結束寵物動畫
  }); // 結束迴圈
} // 結束 updateTravelers 函式