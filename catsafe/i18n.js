// =============================================================
// 多言語対応（日本語 / English / 繁體中文）
// =============================================================

export const LANGS = [
  { code: 'ja',    region: 'JP', short: 'JA', name: '日本語',   sub: '日本語 · Japan' },
  { code: 'en',    region: 'US', short: 'EN', name: 'English',  sub: 'English · International' },
  { code: 'zh-TW', region: 'TW', short: 'ZH', name: '繁體中文', sub: '繁體中文 · 台灣 / 香港' },
];

export const TEXTS = {
  ja: {
    pageTitle: 'ねこまもり | 猫の食べ物・症状チェックと健康記録',
    siteTitle: 'ねこまもり',
    siteSub: '食べ物・症状チェック & 健康ノート',
    langMenuTitle: '地域 / 言語',
    tabFood: '食べ物チェック',
    tabSymptom: '症状チェック',
    tabHospital: '病院検索',
    tabRecords: '猫の記録',
    emergencyText: '🚨 ぐったり・けいれん・呼吸が苦しい・尿が出ない ときは、すぐに動物病院へ',
    emergencyBtn: '近くの病院を探す',

    foodTitle: '🍽️ 食べ物の危険性チェック',
    foodDesc: '猫が食べてしまった物・食べさせたい物を入力してください。獣医療情報をもとにしたデータベースで危険度を判定し、あわせて AI（Gemini）が入力内容に応じた詳しいアドバイスを表示します。',
    foodPlaceholder: '例：チョコレート、玉ねぎ、もやし…',
    foodCheckBtn: 'チェック',
    examplesLabel: 'よくある例：',
    foodExamples: ['チョコレート', '玉ねぎ', 'ニンニク', 'ブドウ', '緑茶', '牛乳', 'もやし', 'ユリ', 'ささみ'],
    dbSummary: '📚 データベースに登録されている食べ物一覧を見る',
    legendDanger: '⛔ 危険：食べてはいけないもの',
    legendCaution: '⚠️ 注意：条件によって危険性があるもの',
    legendSafe: '✅ 比較的安全：一般的に問題が少ないもの',

    symptomTitle: '🩺 猫の症状チェック',
    symptomDesc: '何を食べたか分からないときや、気になる様子があるときに、症状を入力してください。考えられる原因・食べた物の心当たり・危険度・対処方法を表示します。',
    symptomPlaceholder: '例：猫が吐いてしまった。さっきまで元気だったけど、少し元気がない。',
    useProfileLabel: '記録中の猫のプロフィール（年齢・持病など）をAIに伝える',
    symptomCheckBtn: '症状をチェック',
    symptomExamplesLabel: '例：',
    symptomExamples: [
      '猫がずっと鳴いているのはなぜ？',
      '猫の鳴き声が枯れているけど大丈夫？',
      '猫が水をあまり飲まない。',
      '猫が吐いてしまった。',
      'トイレに何度も行くのにおしっこが出ない',
      'よだれが出て口を気にしている',
    ],

    hospitalTitle: '🏥 近くの動物病院を探す',
    hospitalDesc: '現在地、または住所・駅名から近くの動物病院を探します。営業時間・電話番号は地図データ（OpenStreetMap）の情報です。受診前に必ず電話で確認してください。',
    locateBtn: '📍 現在地から探す',
    placePlaceholder: '住所・駅名で探す（例：渋谷駅）',
    searchBtn: '検索',
    radiusLabel: '範囲',
    openOnlyLabel: '営業中のみ（営業時間が分かる病院）',
    hospitalInitMsg: '「現在地から探す」を押すか、住所・駅名を入力してください。',

    recordsTitle: '📒 猫の記録',
    recordsDesc: '猫のプロフィール、毎日の食事、健康状態を記録します。',
    subProfile: '🐈 プロフィール',
    subMeal: '🍚 食事記録',
    subHealth: '💗 健康記録',
    subHistory: '🗂️ 履歴・グラフ',
    lblName: '名前',
    lblBirthday: '誕生日（わかれば）',
    lblAgeText: '年齢（誕生日不明の場合）',
    lblSex: '性別',
    lblNeutered: '避妊・去勢',
    lblWeight: '体重（kg）',
    lblBreed: '猫種',
    lblNotes: '持病・アレルギー・メモ',
    btnSave: '保存する',
    btnNewCat: '＋ 新しい猫を追加',
    btnDeleteCat: 'この猫を削除',
    lblDate: '日付',
    lblTime: '時間',
    lblKind: '種類',
    lblMealFood: '食べた物',
    lblAmount: '量（g）',
    lblEaten: '食べ具合',
    lblMemo: 'メモ',
    btnSaveMeal: '食事を記録',
    lblEnergy: '元気',
    lblAppetite: '食欲',
    lblWater: '飲水量',
    lblStool: 'うんち',
    lblUrine: 'おしっこ',
    lblVomit: '嘔吐',
    btnSaveHealth: '健康状態を記録',
    weightChartTitle: '⚖️ 体重の変化',
    historyTitle: '🗂️ 記録の履歴',
    filterAll: 'すべて',
    filterMeal: '食事のみ',
    filterHealth: '健康のみ',

    footer1: '⚠️ このサイトの情報は一般的な参考情報であり、獣医師による診断の代わりにはなりません。心配なときは迷わず動物病院に相談してください。',
    footer2: '危険度データ参考: ASPCA Animal Poison Control Center / 環境省「飼い主のためのペットフード・ガイドライン」ほか ・ 地図データ: © OpenStreetMap contributors ・ AI: Google Gemini',

    // 動的表示
    lvDanger: '危険', lvDangerDesc: '食べてはいけないもの',
    lvCaution: '注意', lvCautionDesc: '条件によって危険性があるもの',
    lvSafe: '比較的安全', lvSafeDesc: '一般的に猫が食べても問題が少ないもの',
    lvUnknown: '判定不可', lvUnknownDesc: '情報が不足しているもの',
    urgEmergency: 'すぐに動物病院へ',
    urgSoon: '早めに受診を',
    urgWatch: '様子を見て判断',
    aiThinking: 'AIが考えています…',
    aiAnalyzing: 'AIが症状を分析しています…',
    aiBadge: '🤖 AI参考情報',
    dbBadge: '📚 獣医療データベース判定',
    aiNotFoundTitle: (q) => `「${q}」はデータベースに登録がありません。`,
    aiNotFoundSub: 'AI（Gemini）が一般的な獣医療情報をもとに参考判定します。',
    aiSupTitle: 'AIによる補足説明',
    aiSupDesc: '危険度はデータベースの判定を優先しています',
    aiSummaryTitle: 'AIによる分析',
    secWhy: 'なぜ？',
    secReason: '理由',
    secSymptoms: '起こりうる症状',
    secOnset: '症状が出るまで',
    secAction: '🐾 対処方法',
    secVet: 'こんなときは動物病院へ',
    secCauses: '考えられる原因',
    secFoods: '🍽️ 食べた物の心当たり',
    secHomeCare: '🐾 自宅でできること',
    secCheckPoints: '✅ 確認してほしいこと',
    aiDisclaimer: '※AIの回答は誤りを含む可能性があります。少しでも心配なときは動物病院に電話で相談してください。',
    aiErrorTitle: 'AIの回答を取得できませんでした。',
    btnFindHospital: '🏥 近くの動物病院を探す',
    btnCheckSymptom: '🩺 症状から調べる',
    storageCloud: '☁️ Firebase',
    storageLocal: '💾 ローカル',
    storageNoteCloud: '（記録は Firebase Firestore に保存されます）',
    storageNoteLocal: '（Firebase 未設定のため、このブラウザに保存されます）',
    noCatOption: '🐈 猫を登録してください',
  },

  en: {
    pageTitle: 'NekoMamori | Cat Food & Symptom Checker',
    siteTitle: 'NekoMamori',
    siteSub: 'Food & Symptom Checker · Health Log',
    langMenuTitle: 'Region / Language',
    tabFood: 'Food Check',
    tabSymptom: 'Symptom Check',
    tabHospital: 'Vet Search',
    tabRecords: 'Cat Log',
    emergencyText: '🚨 Collapse, seizures, trouble breathing, or unable to urinate? Go to a vet immediately.',
    emergencyBtn: 'Find Nearby Vets',

    foodTitle: '🍽️ Cat Food Safety Checker',
    foodDesc: 'Enter what your cat ate or what you want to feed them. We check a veterinary database first and also show tailored advice from Gemini AI.',
    foodPlaceholder: 'e.g., chocolate, onion, bean sprouts...',
    foodCheckBtn: 'Check',
    examplesLabel: 'Common items:',
    foodExamples: ['Chocolate', 'Onion', 'Garlic', 'Grape', 'Green tea', 'Milk', 'Bean sprouts', 'Lily', 'Chicken'],
    dbSummary: '📚 View all foods in the database',
    legendDanger: '⛔ Danger: Do NOT feed',
    legendCaution: '⚠️ Caution: Risky depending on conditions',
    legendSafe: '✅ Relatively Safe: Generally low risk',

    symptomTitle: '🩺 Cat Symptom Checker',
    symptomDesc: 'Not sure what your cat ate or noticed unusual behavior? Describe the symptoms to see possible causes, food suspects, urgency, and next steps.',
    symptomPlaceholder: 'e.g., My cat just vomited and seems a little lethargic.',
    useProfileLabel: 'Share my cat’s profile (age, conditions, etc.) with AI',
    symptomCheckBtn: 'Check Symptoms',
    symptomExamplesLabel: 'Examples:',
    symptomExamples: [
      'Why does my cat keep meowing?',
      'My cat’s voice sounds hoarse. Is it okay?',
      'My cat isn’t drinking much water.',
      'My cat threw up.',
      'My cat keeps visiting the litter box but can’t urinate.',
      'My cat is drooling and pawing at its mouth.',
    ],

    hospitalTitle: '🏥 Find Nearby Animal Hospitals',
    hospitalDesc: 'Search nearby vet clinics by current location or place name. Hours and phone numbers come from OpenStreetMap—always call ahead to confirm.',
    locateBtn: '📍 Use My Location',
    placePlaceholder: 'Search city or station (e.g., Shibuya)',
    searchBtn: 'Search',
    radiusLabel: 'Radius',
    openOnlyLabel: 'Open now only (known hours)',
    hospitalInitMsg: 'Tap "Use My Location" or enter an address / station name.',

    recordsTitle: '📒 Cat Health & Meal Log',
    recordsDesc: 'Track your cat’s profile, daily meals, and health records.',
    subProfile: '🐈 Profile',
    subMeal: '🍚 Meal Log',
    subHealth: '💗 Health Log',
    subHistory: '🗂️ History & Chart',
    lblName: 'Name',
    lblBirthday: 'Birthday (optional)',
    lblAgeText: 'Age (if birthday unknown)',
    lblSex: 'Sex',
    lblNeutered: 'Spayed / Neutered',
    lblWeight: 'Weight (kg)',
    lblBreed: 'Breed',
    lblNotes: 'Conditions / Allergies / Notes',
    btnSave: 'Save',
    btnNewCat: '+ Add New Cat',
    btnDeleteCat: 'Delete This Cat',
    lblDate: 'Date',
    lblTime: 'Time',
    lblKind: 'Type',
    lblMealFood: 'Food',
    lblAmount: 'Amount (g)',
    lblEaten: 'Appetite',
    lblMemo: 'Notes',
    btnSaveMeal: 'Save Meal',
    lblEnergy: 'Energy',
    lblAppetite: 'Appetite',
    lblWater: 'Water Intake',
    lblStool: 'Stool',
    lblUrine: 'Urine',
    lblVomit: 'Vomiting',
    btnSaveHealth: 'Save Health Log',
    weightChartTitle: '⚖️ Weight Trend',
    historyTitle: '🗂️ Record History',
    filterAll: 'All',
    filterMeal: 'Meals Only',
    filterHealth: 'Health Only',

    footer1: '⚠️ Information on this site is for general reference only and does not replace veterinary diagnosis. When in doubt, contact a vet.',
    footer2: 'References: ASPCA Animal Poison Control Center, Ministry of the Environment (JP) · Map: © OpenStreetMap contributors · AI: Google Gemini',

    lvDanger: 'Danger', lvDangerDesc: 'Do NOT feed to cats',
    lvCaution: 'Caution', lvCautionDesc: 'May be risky depending on amount/condition',
    lvSafe: 'Relatively Safe', lvSafeDesc: 'Generally low risk for cats',
    lvUnknown: 'Unknown', lvUnknownDesc: 'Insufficient information',
    urgEmergency: 'Go to a Vet Immediately',
    urgSoon: 'See a Vet Soon',
    urgWatch: 'Monitor Carefully',
    aiThinking: 'AI is thinking…',
    aiAnalyzing: 'AI is analyzing symptoms…',
    aiBadge: '🤖 AI Reference',
    dbBadge: '📚 Veterinary DB',
    aiNotFoundTitle: (q) => `"${q}" is not in our database.`,
    aiNotFoundSub: 'Gemini AI will provide a reference assessment based on general veterinary knowledge.',
    aiSupTitle: 'AI Additional Advice',
    aiSupDesc: 'Safety level follows our veterinary database',
    aiSummaryTitle: 'AI Analysis',
    secWhy: 'Why?',
    secReason: 'Reason',
    secSymptoms: 'Possible Symptoms',
    secOnset: 'Onset Time',
    secAction: '🐾 What to Do',
    secVet: 'When to See a Vet',
    secCauses: 'Possible Causes',
    secFoods: '🍽️ Possible Ingested Items',
    secHomeCare: '🐾 Home Care',
    secCheckPoints: '✅ Things to Check',
    aiDisclaimer: '※AI responses may contain errors and are not a medical diagnosis. Please call a vet if you are worried.',
    aiErrorTitle: 'Could not get an AI response.',
    btnFindHospital: '🏥 Find Nearby Vets',
    btnCheckSymptom: '🩺 Check Symptoms',
    storageCloud: '☁️ Firebase',
    storageLocal: '💾 Local',
    storageNoteCloud: ' (Saved to Firebase Firestore)',
    storageNoteLocal: ' (Saved in this browser; Firebase not configured)',
    noCatOption: '🐈 Register a cat',
  },

  'zh-TW': {
    pageTitle: '貓咪守護 | 貓咪食物安全・症狀檢查與健康紀錄',
    siteTitle: '貓咪守護',
    siteSub: '食物・症狀檢查 & 健康筆記',
    langMenuTitle: '地區 / 語言',
    tabFood: '食物檢查',
    tabSymptom: '症狀檢查',
    tabHospital: '醫院搜尋',
    tabRecords: '貓咪紀錄',
    emergencyText: '🚨 若出現虛弱無力、抽搐、呼吸困難或尿不出來，請立即前往動物醫院',
    emergencyBtn: '尋找附近醫院',

    foodTitle: '🍽️ 食物危險性檢查',
    foodDesc: '請輸入貓咪誤食或想餵食的食物。我們會優先依據獸醫資料進行危險度判定，並同時由 AI（Gemini）提供針對性的詳細建議。',
    foodPlaceholder: '例：巧克力、洋蔥、豆芽菜…',
    foodCheckBtn: '檢查',
    examplesLabel: '常見範例：',
    foodExamples: ['巧克力', '洋蔥', '大蒜', '葡萄', '綠茶', '牛奶', '豆芽菜', '百合', '雞胸肉'],
    dbSummary: '📚 查看資料庫中登錄的所有食物',
    legendDanger: '⛔ 危險：絕對不可食用',
    legendCaution: '⚠️ 注意：視條件可能有危險',
    legendSafe: '✅ 相對安全：一般情況下較無問題',

    symptomTitle: '🩺 貓咪症狀檢查',
    symptomDesc: '不知道貓咪吃了什麼，或發現異常行為時，請輸入症狀。系統將顯示可能原因、誤食線索、緊急程度與處理方式。',
    symptomPlaceholder: '例：貓咪剛才吐了，看起來有點沒精神。',
    useProfileLabel: '將目前紀錄中貓咪的資料（年齡、病史等）提供給 AI 參考',
    symptomCheckBtn: '檢查症狀',
    symptomExamplesLabel: '範例：',
    symptomExamples: [
      '為什麼貓咪一直叫？',
      '貓咪聲音沙啞沒關係嗎？',
      '貓咪不太喝水怎麼辦？',
      '貓咪吐了。',
      '一直跑貓砂盆卻尿不出來',
      '流口水且一直抓嘴巴',
    ],

    hospitalTitle: '🏥 尋找附近的動物醫院',
    hospitalDesc: '透過目前位置或地名搜尋附近的動物醫院。營業時間與電話來自 OpenStreetMap，就診前請務必先致電確認。',
    locateBtn: '📍 使用目前位置搜尋',
    placePlaceholder: '輸入地址或車站（例：台北車站、渋谷駅）',
    searchBtn: '搜尋',
    radiusLabel: '範圍',
    openOnlyLabel: '僅顯示營業中（有標示營業時間者）',
    hospitalInitMsg: '請點擊「使用目前位置搜尋」，或輸入地址／車站名稱。',

    recordsTitle: '📒 貓咪健康與飲食紀錄',
    recordsDesc: '記錄貓咪的基本資料、每日飲食與健康狀態。',
    subProfile: '🐈 基本資料',
    subMeal: '🍚 飲食紀錄',
    subHealth: '💗 健康紀錄',
    subHistory: '🗂️ 歷史與圖表',
    lblName: '名字',
    lblBirthday: '生日（若知道）',
    lblAgeText: '年齡（若不知生日）',
    lblSex: '性別',
    lblNeutered: '結紮',
    lblWeight: '體重（kg）',
    lblBreed: '品種',
    lblNotes: '病史・過敏・備註',
    btnSave: '儲存',
    btnNewCat: '＋ 新增貓咪',
    btnDeleteCat: '刪除此貓咪',
    lblDate: '日期',
    lblTime: '時間',
    lblKind: '種類',
    lblMealFood: '食物內容',
    lblAmount: '份量（g）',
    lblEaten: '進食狀況',
    lblMemo: '備註',
    btnSaveMeal: '紀錄飲食',
    lblEnergy: '精神',
    lblAppetite: '食慾',
    lblWater: '飲水量',
    lblStool: '排便',
    lblUrine: '排尿',
    lblVomit: '嘔吐',
    btnSaveHealth: '紀錄健康狀態',
    weightChartTitle: '⚖️ 體重變化',
    historyTitle: '🗂️ 紀錄歷史',
    filterAll: '全部',
    filterMeal: '僅飲食',
    filterHealth: '僅健康',

    footer1: '⚠️ 本網站資訊僅供一般參考，無法取代獸醫師診斷。若有任何疑慮，請儘速聯繫動物醫院。',
    footer2: '資料參考: ASPCA Animal Poison Control Center / 日本環境省指南等 ・ 地圖資料: © OpenStreetMap contributors ・ AI: Google Gemini',

    lvDanger: '危險', lvDangerDesc: '絕對不可食用',
    lvCaution: '注意', lvCautionDesc: '視條件可能有危險性',
    lvSafe: '相對安全', lvSafeDesc: '一般情況下貓咪食用問題較少',
    lvUnknown: '無法判定', lvUnknownDesc: '資訊不足',
    urgEmergency: '請立即就醫',
    urgSoon: '建議儘早就醫',
    urgWatch: '先觀察狀況',
    aiThinking: 'AI 思考中…',
    aiAnalyzing: 'AI 正在分析症狀…',
    aiBadge: '🤖 AI 參考資訊',
    dbBadge: '📚 獸醫資料庫判定',
    aiNotFoundTitle: (q) => `資料庫中找不到「${q}」。`,
    aiNotFoundSub: '將由 AI（Gemini）依據一般獸醫知識提供參考判定。',
    aiSupTitle: 'AI 補充說明',
    aiSupDesc: '危險度優先採用獸醫資料庫判定',
    aiSummaryTitle: 'AI 症狀分析',
    secWhy: '為什麼？',
    secReason: '原因',
    secSymptoms: '可能出現的症狀',
    secOnset: '症狀出現時間',
    secAction: '🐾 處理方式',
    secVet: '何時該去看獸醫',
    secCauses: '可能的原因',
    secFoods: '🍽️ 可能的誤食項目',
    secHomeCare: '🐾 在家可以做的事',
    secCheckPoints: '✅ 請確認以下事項',
    aiDisclaimer: '※AI 回答可能有誤，不能取代專業診斷。若感到擔心，請直接致電動物醫院諮詢。',
    aiErrorTitle: '無法取得 AI 回答。',
    btnFindHospital: '🏥 尋找附近動物醫院',
    btnCheckSymptom: '🩺 改用症狀查詢',
    storageCloud: '☁️ Firebase',
    storageLocal: '💾 本機儲存',
    storageNoteCloud: '（紀錄將儲存至 Firebase Firestore）',
    storageNoteLocal: '（尚未設定 Firebase，紀錄暫存於此瀏覽器）',
    noCatOption: '🐈 請先新增貓咪',
  },
};

// 英語・繁體中文の食べ物入力でもデータベースにヒットさせる対応表
export const MULTILANG_FOOD_ALIASES = {
  chocolate: ['chocolate', 'cocoa', 'cacao', 'brownie', '巧克力', '可可'],
  onion: ['onion', 'onions', '洋蔥', '洋葱'],
  negi: ['green onion', 'scallion', 'leek', '青蔥', '大蔥', '蔥'],
  garlic: ['garlic', '大蒜', '蒜頭', '蒜'],
  nira: ['chive', 'chives', '韭菜'],
  grape: ['grape', 'grapes', 'raisin', 'raisins', '葡萄', '葡萄乾'],
  greentea: ['green tea', 'tea', 'matcha', 'black tea', 'oolong', '綠茶', '茶', '抹茶', '紅茶', '烏龍茶'],
  coffee: ['coffee', 'caffeine', 'energy drink', 'cola', '咖啡', '咖啡因', '可樂'],
  alcohol: ['alcohol', 'beer', 'wine', 'sake', '酒', '酒精', '啤酒', '紅酒'],
  lily: ['lily', 'lilies', '百合', '百合花'],
  bulbs: ['tulip', 'daffodil', 'hyacinth', '鬱金香', '水仙'],
  medicine: ['medicine', 'drug', 'tylenol', 'ibuprofen', 'acetaminophen', '藥', '止痛藥', '感冒藥'],
  antifreeze: ['antifreeze', 'ice pack', '保冷劑', '防凍液'],
  tobacco: ['tobacco', 'cigarette', 'nicotine', '香菸', '菸', '電子菸'],
  cookedbone: ['chicken bone', 'bone', '雞骨頭', '骨頭'],
  milk: ['milk', 'ice cream', 'cream', '牛奶', '鮮奶', '冰淇淋', '奶油'],
  dairy: ['yogurt', 'cheese', 'butter', '優格', '起司', '乳酪', '奶油'],
  xylitol: ['xylitol', 'gum', '木糖醇', '口香糖'],
  rawseafood: ['squid', 'octopus', 'shrimp', 'crab', '花枝', '透抽', '章魚', '蝦', '螃蟹'],
  tuna: ['tuna', 'sashimi', 'sushi', '鮪魚', '生魚片', '壽司'],
  rawegg: ['raw egg', '生蛋', '生雞蛋'],
  spinach: ['spinach', '菠菜'],
  avocado: ['avocado', '酪梨'],
  nuts: ['nuts', 'macadamia', 'almond', 'walnut', 'peanut', '堅果', '夏威夷豆', '杏仁', '核桃', '花生'],
  processed: ['ham', 'sausage', 'bacon', '火腿', '香腸', '培根'],
  bread: ['bread', 'toast', '麵包', '吐司'],
  pothos: ['pothos', 'monstera', 'aloe', '黃金葛', '龜背芋', '蘆薈', '觀葉植物'],
  dogfood: ['dog food', '狗飼料', '狗糧'],
  catfood: ['cat food', 'cat milk', 'churu', '貓飼料', '貓糧', '肉泥', '貓罐頭'],
  moyashi: ['bean sprouts', 'beansprouts', '豆芽菜', '豆芽'],
  chicken: ['chicken', 'chicken breast', '雞肉', '雞胸肉', '雞柳'],
  whitefish: ['salmon', 'white fish', 'cod', '鮭魚', '白肉魚', '鱈魚'],
  cookedegg: ['boiled egg', 'cooked egg', 'egg', '水煮蛋', '熟蛋', '雞蛋'],
  pumpkin: ['pumpkin', '南瓜'],
  sweetpotato: ['sweet potato', '地瓜', '番薯'],
  cabbage: ['cabbage', 'broccoli', 'carrot', 'cucumber', 'lettuce', '高麗菜', '花椰菜', '紅蘿蔔', '小黃瓜'],
  rice: ['rice', 'white rice', '白飯', '米飯'],
  tofu: ['tofu', '豆腐'],
  apple: ['apple', '蘋果'],
  banana: ['banana', '香蕉'],
  watermelon: ['watermelon', 'melon', 'strawberry', 'blueberry', 'pear', '西瓜', '哈密瓜', '草莓', '藍莓', '梨子'],
  mugicha: ['barley tea', '麥茶'],
};

let currentLang = localStorage.getItem('catsafe_lang') || 'ja';
if (!TEXTS[currentLang]) currentLang = 'ja';

const listeners = new Set();

export function getLang() { return currentLang; }
export function t(key, ...args) {
  const val = TEXTS[currentLang]?.[key] ?? TEXTS.ja[key] ?? key;
  return typeof val === 'function' ? val(...args) : val;
}
export function setLang(code) {
  if (!TEXTS[code]) return;
  currentLang = code;
  localStorage.setItem('catsafe_lang', code);
  document.documentElement.lang = code;
  document.title = t('pageTitle');
  applyStaticTranslations();
  listeners.forEach(fn => fn(code));
}
export function onLangChange(fn) { listeners.add(fn); }

export function applyStaticTranslations() {
  document.querySelectorAll('[data-i18n]').forEach(el => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });
}

/** cat.html に直接書かれた日本語テキストを TEXTS.ja に取り込む（HTMLの編集をそのまま反映するため） */
function syncJapaneseFromHtml() {
  if (document.title) TEXTS.ja.pageTitle = document.title.trim();
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.dataset.i18n;
    const text = el.textContent.replace(/\s+/g, ' ').trim();
    if (key && text) TEXTS.ja[key] = text;
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const key = el.dataset.i18nPlaceholder;
    const text = (el.placeholder || '').trim();
    if (key && text) TEXTS.ja[key] = text;
  });
}

/** 言語切り替えドロップダウンを初期化する */
export function initLangPicker() {
  syncJapaneseFromHtml();
  const wrap = document.getElementById('langPicker');
  if (!wrap) return;

  function render() {
    const cur = LANGS.find(l => l.code === currentLang) || LANGS[0];
    wrap.innerHTML = `
      <button type="button" class="lang-btn" id="langBtn" aria-haspopup="listbox" aria-expanded="false">
        <span class="lang-globe" aria-hidden="true">🌐</span>
        <span class="lang-region">${cur.region}</span>
        <span class="lang-short">${cur.short}</span>
        <span class="lang-caret" aria-hidden="true">⌄</span>
      </button>
      <div class="lang-menu" id="langMenu" role="listbox" hidden>
        <div class="lang-menu-head">${t('langMenuTitle')}</div>
        ${LANGS.map(l => `
          <button type="button" class="lang-option ${l.code === currentLang ? 'active' : ''}" role="option" aria-selected="${l.code === currentLang}" data-lang="${l.code}">
            <span class="lang-opt-code">${l.region}</span>
            <span class="lang-opt-text">
              <span class="lang-opt-name">${l.name}</span>
              <span class="lang-opt-sub">${l.sub}</span>
            </span>
            ${l.code === currentLang ? '<span class="lang-check">✓</span>' : ''}
          </button>
        `).join('')}
      </div>`;

    const btn = wrap.querySelector('#langBtn');
    const menu = wrap.querySelector('#langMenu');
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const open = menu.hidden;
      menu.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      btn.classList.toggle('open', open);
    });
    menu.querySelectorAll('[data-lang]').forEach(opt => {
      opt.addEventListener('click', () => {
        menu.hidden = true;
        setLang(opt.dataset.lang);
      });
    });
  }

  document.addEventListener('click', e => {
    if (!wrap.contains(e.target)) {
      const menu = wrap.querySelector('#langMenu');
      const btn = wrap.querySelector('#langBtn');
      if (menu && !menu.hidden) {
        menu.hidden = true;
        btn?.setAttribute('aria-expanded', 'false');
        btn?.classList.remove('open');
      }
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      const menu = wrap.querySelector('#langMenu');
      if (menu) menu.hidden = true;
    }
  });

  onLangChange(render);
  document.documentElement.lang = currentLang;
  document.title = t('pageTitle');
  render();
  applyStaticTranslations();
}
