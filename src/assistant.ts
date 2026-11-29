import { LANG_QUERY } from './catalog';
import { loanBalance, outstandingLoanContacts } from './insights';
import type { ChatLink, Insight, Lang, Ledger, Role } from './types';

export type Answer = { text: string; videoQuery?: string; link?: ChatLink };

function has(text: string, words: string[]): boolean {
  const t = text.toLowerCase();
  const english = ` ${t.replace(/[^a-z0-9]+/g, ' ').trim()} `;
  return words.some((word) => {
    const term = word.toLowerCase();
    if (/^[a-z0-9\s&'-]+$/.test(term)) {
      const normalizedTerm = ` ${term.replace(/[^a-z0-9]+/g, ' ').trim()} `;
      return english.includes(normalizedTerm);
    }
    return t.includes(term);
  });
}

const LINES = {
  greet: {
    en: 'Hello. Tell me a sale, a cost, or a crop problem.',
    hi: 'नमस्ते। बिक्री, खर्च, या फसल की समस्या बोलिए।',
    te: 'నమస్కారం. అమ్మకం, ఖర్చు, లేదా పంట సమస్య చెప్పండి.',
    ta: 'வணக்கம். விற்பனை, செலவு, அல்லது பயிர் பிரச்சனையைச் சொல்லுங்கள்.',
  },
  wilt: {
    en: 'Wilting or curling leaves can mean too much water, too little water, or a sickness in the soil. Do not pour extra fertilizer on a wilting plant. Water the root, not the leaves. If it stays wilted, do not grow the same crop in that spot next season. I can play a lesson.',
    hi: 'पत्तियाँ मुरझाना या मुड़ना ज्यादा पानी, कम पानी, या मिट्टी की बीमारी हो सकती है। मुरझाए पौधे पर और खाद मत डालिए। पानी जड़ में दीजिए। अगर वैसी ही रहे तो अगली बार वहाँ यही फसल न लगाएँ। मैं एक पाठ चला सकता हूँ।',
    te: 'ఆకులు వాడిపోవడం లేదా చుట్టుకోవడం ఎక్కువ నీళ్లు, తక్కువ నీళ్లు, లేదా మట్టి జబ్బు కావచ్చు. వాడిన మొక్కపై మరింత ఎరువు వేయకండి. నీళ్లు వేరుకే పెట్టండి. అలాగే ఉంటే వచ్చే సారి అక్కడ ఇదే పంట వేయకండి. నేను ఒక పాఠం వినిపిస్తాను.',
    ta: 'இலை வாடுதல் அல்லது சுருங்குதல் அதிக நீர், குறைந்த நீர், அல்லது மண் நோயாக இருக்கலாம். வாடிய செடியில் மேலும் உரம் போட வேண்டாம். தண்ணீரை வேரில் ஊற்றுங்கள். அப்படியே இருந்தால் அடுத்த பருவத்தில் அங்கே இதே பயிரைப் போட வேண்டாம். ஒரு பாடத்தை இயக்குகிறேன்.',
  },
  rotate: {
    en: 'Do not plant the same crop in the same soil every season. After paddy or cotton, a pulse helps the soil. After tomato or chilli, wait before planting them again.',
    hi: 'हर मौसम में उसी मिट्टी में वही फसल न लगाएँ। धान या कपास के बाद दाल मिट्टी के लिए अच्छी है। टमाटर या मिर्च के बाद उन्हें दोबारा लगाने से पहले रुकिए।',
    te: 'ప్రతి సీజన్‌లో అదే మట్టిలో అదే పంట వేయకండి. వరి లేదా పత్తి తర్వాత పప్పు మట్టికి మంచిది. టమాట లేదా మిరప తర్వాత మళ్లీ వేసే ముందు ఆగండి.',
    ta: 'ஒவ்வொரு பருவமும் அதே மண்ணில் அதே பயிரைப் போட வேண்டாம். நெல் அல்லது பருத்திக்குப் பின் ஒரு பயறு மண்ணுக்கு நல்லது. தக்காளி அல்லது மிளகாய்க்குப் பின் மீண்டும் போடுவதற்கு முன் காத்திருங்கள்.',
  },
  feed: {
    en: 'Feed the soil, not only the plant. Add compost or dung, and a pulse crop in the rotation. If a plant is already wilting, do not add more fertilizer. A lesson can show the idea.',
    hi: 'सिर्फ पौधे को नहीं, मिट्टी को भी खाद दीजिए। गोबर या कंपोस्ट डालिए, और फसल चक्र में दाल रखिए। पौधा पहले से मुरझाया हो तो और खाद मत डालिए।',
    te: 'మొక్కకే కాదు, మట్టికి కూడా ఆహారం ఇవ్వండి. కంపోస్ట్ లేదా పేడ వేయండి, పంట మార్పులో పప్పు ఉంచండి. మొక్క ఇప్పటికే వాడితే మరింత ఎరువు వేయకండి.',
    ta: 'செடிக்கு மட்டும் அல்ல, மண்ணுக்கும் உரம் கொடுங்கள். மட்கு அல்லது சாணம் போடுங்கள், சுழற்சியில் பயறு வையுங்கள். செடி ஏற்கனவே வாடியிருந்தால் மேலும் உரம் போட வேண்டாம்.',
  },
  store: {
    en: 'Dry the grain in the sun before you store it. Keep it off the damp floor, in a clean sack, away from wet walls.',
    hi: 'रखने से पहले अनाज को धूप में सुखाएँ। गीले फर्श से ऊपर, साफ बोरे में, गीली दीवार से दूर रखें।',
    te: 'నిల్వ చేసే ముందు ధాన్యాన్ని ఎండలో ఆరబెట్టండి. తడి నేలపై కాకుండా, శుభ్రమైన సంచిలో, తడి గోడకు దూరంగా ఉంచండి.',
    ta: 'சேமிப்பதற்கு முன் தானியத்தை வெயிலில் உலர்த்துங்கள். ஈரத் தரைக்கு மேலே, சுத்தமான மூட்டையில், ஈரச் சுவருக்குத் தள்ளியே வையுங்கள்.',
  },
  noise: {
    en: 'In a loud market, come close to the phone and tap before you speak. Munshi writes a number only after it hears you. If it is not sure, it will ask you to confirm.',
    hi: 'शोर वाले बाज़ार में फोन के पास आकर पहले बटन दबाइए, फिर बोलिए। मुंशी तभी आंकड़ा लिखता है जब वह आपको सुने। पक्का न हो तो वह आपसे पूछ लेगा।',
    te: 'శబ్దం ఉన్న మార్కెట్‌లో ఫోన్ దగ్గరకు వచ్చి ముందు నొక్కి మాట్లాడండి. మున్షి మిమ్మల్ని విన్న తర్వాతే లెక్క రాస్తాడు. ఖచ్చితంగా లేకపోతే మిమ్మల్ని అడుగుతాడు.',
    ta: 'இரைச்சலான சந்தையில் தொலைபேசி அருகில் வந்து முதலில் தட்டிப் பேசுங்கள். முன்ஷி உங்களைக் கேட்ட பிறகே எண்ணை எழுதும். உறுதி இல்லையென்றால் உங்களிடம் கேட்கும்.',
  },
  wage: {
    en: 'Say the work, the hours, and the wage. For example: work painting 6 hours 600. I will keep what is not paid yet.',
    hi: 'काम, घंटे और मज़दूरी बोलिए। जैसे: काम पेंट 6 घंटे 600। जो बाकी है उसे मैं रखूँगा।',
    te: 'పని, గంటలు, కూలీ చెప్పండి. ఉదాహరణ: పని రంగు 6 గంటలు 600. ఇంకా బాకీ ఉన్నది నేను ఉంచుతాను.',
    ta: 'வேலை, மணி, கூலியைச் சொல்லுங்கள். எடுத்துக்காட்டு: வேலை வண்ணம் 6 மணி 600. இன்னும் பாக்கியை நான் வைத்திருப்பேன்.',
  },
  credit: {
    en: 'Say the person and the amount. For example: loan Ramesh 500 rice. I will remember it and speak the bill.',
    hi: 'व्यक्ति और रकम बोलिए। जैसे: उधार रमेश 500 चावल। मैं याद रखूँगा और बिल सुनाऊँगा।',
    te: 'వ్యక్తి పేరు, మొత్తం చెప్పండి. ఉదాహరణ: అప్పు రమేష్ 500 బియ్యం. నేను గుర్తుంచుకుని బిల్లు వినిపిస్తాను.',
    ta: 'நபர் பெயரையும் தொகையையும் சொல்லுங்கள். எடுத்துக்காட்டு: கடன் ரமேஷ் 500 அரிசி. நான் நினைவில் வைத்து பில்லைச் சொல்வேன்.',
  },
  howto: {
    en: 'Tap the round button, then speak. You can also tap the big buttons if the market is too loud.',
    hi: 'गोल बटन दबाइए, फिर बोलिए। बाज़ार बहुत शोर वाला हो तो बड़े बटन भी दबा सकते हैं।',
    te: 'గుండ్రని బటన్ నొక్కి మాట్లాడండి. మార్కెట్ శబ్దంగా ఉంటే పెద్ద బటన్లు కూడా నొక్కవచ్చు.',
    ta: 'வட்டப் பொத்தானைத் தட்டிப் பேசுங்கள். சந்தை இரைச்சலாக இருந்தால் பெரிய பொத்தான்களையும் தட்டலாம்.',
  },
};

const FALLBACK: Record<Role, Record<Lang, string>> = {
  farmer: {
    en: 'I can answer crop questions and summarize your saved sales, costs, and profit. Tell me the crop and symptom, or ask “Show my data.”',
    hi: 'मैं फसल के सवालों और दर्ज बिक्री, खर्च व मुनाफ़े में मदद कर सकता हूँ। फसल और लक्षण बताएँ या “मेरा हिसाब दिखाओ” पूछें।',
    te: 'పంట ప్రశ్నలకు, నమోదైన అమ్మకాలు, ఖర్చులు, లాభానికి సహాయం చేయగలను. పంట, లక్షణం చెప్పండి లేదా “నా లెక్కలు చూపించు” అని అడగండి.',
    ta: 'பயிர் கேள்விகளுக்கும் பதிவு செய்த விற்பனை, செலவு, லாபத்திற்கும் உதவுவேன். பயிர், அறிகுறியைச் சொல்லுங்கள் அல்லது “என் விவரங்களைக் காட்டு” என்று கேளுங்கள்.',
  },
  shop: {
    en: 'I can record purchases, sales, expenses, and loans, or summarize your saved data and profit. Ask “Show my data” or “Am I on profit or loss?”',
    hi: 'मैं खरीद, बिक्री, खर्च और उधार दर्ज कर सकता हूँ। “मेरा हिसाब दिखाओ” या “मुनाफ़ा है या नुकसान?” पूछें।',
    te: 'కొనుగోళ్లు, అమ్మకాలు, ఖర్చులు, అప్పులు నమోదు చేయగలను. “నా లెక్కలు చూపించు” లేదా “లాభమా నష్టమా?” అని అడగండి.',
    ta: 'வாங்குதல், விற்பனை, செலவு, கடனைப் பதிவு செய்யலாம். “என் விவரங்களைக் காட்டு” அல்லது “லாபமா நட்டமா?” என்று கேளுங்கள்.',
  },
  labour: {
    en: 'I can total recorded work and wages by day, week, or month. Worker names and attendance are not stored, so I cannot identify absences or Ramesh’s pay.',
    hi: 'मैं दिन, हफ्ते या महीने की दर्ज मज़दूरी जोड़ सकता हूँ। कामगारों के नाम और हाज़िरी नहीं हैं, इसलिए अनुपस्थिति या रमेश की मज़दूरी नहीं बता सकता।',
    te: 'రోజు, వారం, నెలవారీ పని, కూలీ మొత్తాలను లెక్కించగలను. పేర్లు, హాజరు నమోదు కావు కాబట్టి గైర్హాజరు లేదా రమేష్ కూలీ చెప్పలేను.',
    ta: 'நாள், வாரம், மாதத்திற்கான வேலை, கூலியைத் தொகுக்கலாம். பெயரும் வருகையும் இல்லாததால் வராதவரையோ ரமேஷின் கூலியையோ சொல்ல முடியாது.',
  },
};

const PROFIT_QUESTION: Record<Lang, string> = {
  en: 'What is my profit this week?',
  hi: 'इस हफ्ते मेरा मुनाफ़ा कितना है?',
  te: 'ఈ వారం నా లాభం ఎంత?',
  ta: 'இந்த வாரம் என் லாபம் எவ்வளவு?',
};

export function suggestions(role: Role, lang: Lang): string[] {
  const bank: Record<Role, Record<Lang, string[]>> = {
    farmer: {
      en: ['Why are the leaves wilting?', 'When should I change the crop?', 'How do I store grain?', 'How much did I spend on labour today?'],
      hi: ['पत्तियाँ क्यों मुरझा रही हैं?', 'फसल कब बदलूँ?', 'अनाज कैसे रखूँ?', 'आज मज़दूरी पर कितना खर्च हुआ?'],
      te: ['ఆకులు ఎందుకు వాడిపోతున్నాయి?', 'పంట ఎప్పుడు మార్చాలి?', 'ధాన్యం ఎలా నిల్వ చేయాలి?', 'ఈరోజు కూలీకి ఎంత ఖర్చైంది?'],
      ta: ['இலை ஏன் வாடுகிறது?', 'பயிரை எப்போது மாற்றலாம்?', 'தானியத்தை எப்படி சேமிப்பது?', 'இன்று கூலிக்கு எவ்வளவு செலவானது?'],
    },
    shop: {
      en: ['How do I record a purchase?', 'How do I record a sale?', 'How do I record money I borrowed?', 'How do I record a loan repayment?', 'How do I add credit?'],
      hi: ['खरीद कैसे दर्ज करूँ?', 'बिक्री कैसे दर्ज करूँ?', 'लिया हुआ उधार कैसे दर्ज करूँ?', 'उधार वापस कैसे दर्ज करूँ?', 'उधार कैसे जोड़ूँ?'],
      te: ['కొనుగోలును ఎలా నమోదు చేయాలి?', 'అమ్మకాన్ని ఎలా నమోదు చేయాలి?', 'తీసుకున్న అప్పును ఎలా నమోదు చేయాలి?', 'తిరిగి చెల్లించిన అప్పును ఎలా నమోదు చేయాలి?', 'అప్పు ఎలా చేర్చాలి?'],
      ta: ['வாங்கியதை எப்படிப் பதிவு செய்வது?', 'விற்பனையை எப்படிப் பதிவு செய்வது?', 'வாங்கிய கடனை எப்படிப் பதிவு செய்வது?', 'கடனைத் திருப்பிச் செலுத்தியதை எப்படிப் பதிவு செய்வது?', 'கடனை எப்படிச் சேர்ப்பது?'],
    },
    labour: {
      en: ['How much did I spend on labour today?', 'How much did I spend on labour this week?', 'How much did I spend on labour this month?', 'How many workers worked today?', 'Who was absent today?', 'How much salary do I owe Ramesh?'],
      hi: ['आज मज़दूरी पर कितना खर्च हुआ?', 'इस हफ्ते मज़दूरी पर कितना खर्च हुआ?', 'इस महीने मज़दूरी पर कितना खर्च हुआ?', 'आज कितने काम के रिकॉर्ड हैं?', 'आज कौन अनुपस्थित था?', 'रमेश की कितनी मज़दूरी बाकी है?'],
      te: ['ఈరోజు కూలీకి ఎంత ఖర్చైంది?', 'ఈ వారం కూలీకి ఎంత ఖర్చైంది?', 'ఈ నెల కూలీకి ఎంత ఖర్చైంది?', 'ఈరోజు ఎంతమంది పని చేశారు?', 'ఈరోజు ఎవరు రాలేదు?', 'రమేష్‌కు ఎంత జీతం బాకీ ఉంది?'],
      ta: ['இன்று கூலிக்கு எவ்வளவு செலவானது?', 'இந்த வாரம் கூலிக்கு எவ்வளவு செலவானது?', 'இந்த மாதம் கூலிக்கு எவ்வளவு செலவானது?', 'இன்று எத்தனை பேர் வேலை செய்தார்கள்?', 'இன்று யார் வரவில்லை?', 'ரமேஷுக்கு எவ்வளவு சம்பளம் பாக்கி?'],
    },
  };
  const common: Record<Lang, string[]> = {
    en: ['Show my data', 'Am I on profit or loss?', 'Show videos about paddy pests'],
    hi: ['मेरा हिसाब दिखाओ', 'मुनाफ़ा है या नुकसान?', 'धान के कीटों के वीडियो दिखाओ'],
    te: ['నా లెక్కలు చూపించు', 'లాభమా నష్టమా?', 'వరి పురుగుల గురించి వీడియోలు చూపించు'],
    ta: ['என் விவரங்களைக் காட்டு', 'லாபமா நட்டமா?', 'நெல் பூச்சி பற்றிய காணொளிகளைக் காட்டு'],
  };
  return [...bank[role][lang], ...common[lang], PROFIT_QUESTION[lang]];
}

const OPEN_LESSONS: Record<Lang, string> = {
  en: 'Open lessons',
  hi: 'पाठ देखें',
  te: 'పాఠాలు చూడండి',
  ta: 'பாடங்களைப் பாருங்கள்',
};

const OPEN_RECORDS: Record<Lang, string> = {
  en: 'View records',
  hi: 'हिसाब देखें',
  te: 'లెక్కలు చూడండి',
  ta: 'பதிவுகளைப் பாருங்கள்',
};

const OPEN_PROFIT: Record<Lang, string> = {
  en: 'Open profit tracker',
  hi: 'मुनाफ़ा देखें',
  te: 'లాభాల లెక్కలు చూడండి',
  ta: 'லாபக் கணக்கைப் பாருங்கள்',
};

const OPEN_CHAT: Record<Lang, string> = {
  en: 'Open chat',
  hi: 'बातचीत खोलें',
  te: 'చాట్ తెరవండి',
  ta: 'உரையாடலைத் திறக்கவும்',
};

const OPEN_LANGUAGE: Record<Lang, string> = {
  en: 'Select language',
  hi: 'भाषा चुनें',
  te: 'భాష ఎంచుకోండి',
  ta: 'மொழியைத் தேர்ந்தெடுக்கவும்',
};

const RECORD_TERMS = ['my records', 'show records', 'view records', 'saved entries', 'all entries', 'ledger', 'मेरे हिसाब', 'నా లెక్కలు', 'என் பதிவுகள்'];
const SALES_TERMS = ['sale', 'sales', 'sell', 'sold', 'earn', 'earned', 'earnings', 'income', 'revenue', 'बिक्री', 'कमाई', 'అమ్మకం', 'అమ్మకాలు', 'ఆదాయం', 'விற்பனை', 'வருமானம்'];
const EXPENSE_TERMS = ['expense', 'expenses', 'expenditure', 'spend', 'spent', 'cost', 'costs', 'ఖర్చు', 'खर्च', 'செலவு'];
const PROFIT_TERMS = ['profit', 'profits', 'loss', 'losses', 'profit and loss', 'profit & loss', 'मुनाफा', 'लाभ', 'नुकसान', 'లాభం', 'నష్టం', 'லாபம்', 'நட்டம்'];
const FINANCIAL_TERMS = [...PROFIT_TERMS, ...SALES_TERMS, ...EXPENSE_TERMS, 'spending'];
const REPORT_INTENT = [
  'my profit', 'my loss', 'my sales', 'my expenses', 'my costs', 'my income', 'my earnings', 'my spending', 'my revenue',
  'net profit', 'profit tracker', 'loss tracker', 'profit and loss', 'profit & loss',
  'this week', 'today', 'weekly', 'total sales', 'total expenses', 'total profit', 'total cost', 'total revenue',
  'show my', 'show me profit', 'show me sales', 'show me expenses', 'show profit', 'show sales', 'show expenses', 'how much', 'summary',
  'मेरा मुनाफा', 'मेरा लाभ', 'मेरी बिक्री', 'मेरी कमाई', 'इस हफ्ते', 'कितना',
  'నా లాభం', 'నా అమ్మకాలు', 'నా ఖర్చు', 'ఈ వారం', 'ఎంత',
  'என் லாபம்', 'என் விற்பனை', 'என் செலவு', 'இந்த வாரம்', 'எவ்வளவு',
];

const CREATE_INTENT = ['add', 'create', 'make', 'new', 'start', 'చేర్చు', 'சேர்', 'जोड़ें'];
const RECORD_INTENT = ['record', 'records', 'entry', 'entries', 'sale', 'sales', 'expense', 'expenses', 'work', 'credit', 'रिकॉर्ड', 'हिसाब', 'లెక్క', 'பதிவு'];
const ITEM_INTENT = ['item', 'items', 'stock', 'सामान', 'वस्तुएँ', 'వస్తువు', 'సరుకు', 'பொருள்'];
const UPDATE_INTENT = ['update', 'edit', 'change', 'modify', 'सुधार', 'बदल', 'మార్చు', 'సవరించు', 'மாற்று'];
const MESSAGE_INTENT = ['message', 'messages', 'chat with munshi', 'i want to chat', 'talk to munshi', 'contact munshi', 'సందేశం', 'செய்தி', 'संदेश'];
const LANGUAGE_INTENT = ['change language', 'change my language', 'switch language', 'select language', 'language settings', 'भाषा बदल', 'भाषा चुन', 'భాష మార్చు', 'భాష ఎంచుకో', 'மொழியை மாற்று', 'மொழியைத் தேர்வு'];
const VIDEO_INTENT = ['video', 'videos', 'watch video', 'watch videos', 'show videos', 'lesson', 'lessons', 'வீடியோ', 'పాఠాలు', 'वीडियो', 'पाठ'];

const ROUTE_MESSAGE: Record<Lang, Record<'message' | 'addRecord' | 'addItem' | 'updateRecord' | 'language' | 'videos', string>> = {
  en: {
    message: 'Opening Ask Munshi. Type a question or tap the microphone to speak.',
    addRecord: 'Opening the dashboard. Choose a sale, expense, credit, or work entry, then enter its details.',
    addItem: 'Opening Records. To add stock, tap the microphone and say “add item rice 10 20” (name, quantity, price).',
    updateRecord: 'Opening Records. You can update a loan balance or stock quantity by voice. Sales and expenses cannot be edited yet.',
    language: 'Opening the language selector. Choose a language from the top bar.',
    videos: 'Searching YouTube for the topic you asked about.',
  },
  hi: {
    message: 'मुंशी से पूछें खुल रहा है। सवाल लिखें या बोलने के लिए माइक्रोफ़ोन दबाएँ।',
    addRecord: 'डैशबोर्ड खुल रहा है। बिक्री, खर्च, उधार या काम चुनें और विवरण भरें।',
    addItem: 'हिसाब खुल रहा है। सामान जोड़ने के लिए माइक्रोफ़ोन दबाकर बोलें: “add item rice 10 20” (नाम, मात्रा, कीमत)।',
    updateRecord: 'हिसाब खुल रहा है। उधार की रकम या सामान की मात्रा आवाज़ से बदल सकते हैं। बिक्री और खर्च अभी संपादित नहीं किए जा सकते।',
    language: 'भाषा चुनने की सुविधा खुल रही है। ऊपर दिए भाषा विकल्प से चुनें।',
    videos: 'आपके पूछे हुए विषय के वीडियो YouTube पर खोज रहा हूँ।',
  },
  te: {
    message: 'మున్షిని అడగండి తెరుస్తున్నాను. ప్రశ్న టైప్ చేయండి లేదా మైక్రోఫోన్ నొక్కి మాట్లాడండి.',
    addRecord: 'డాష్‌బోర్డ్ తెరుస్తున్నాను. అమ్మకం, ఖర్చు, అప్పు లేదా పని ఎంచుకుని వివరాలు నమోదు చేయండి.',
    addItem: 'లెక్కలు తెరుస్తున్నాను. సరుకు చేర్చడానికి మైక్రోఫోన్ నొక్కి “add item rice 10 20” అని చెప్పండి (పేరు, పరిమాణం, ధర).',
    updateRecord: 'లెక్కలు తెరుస్తున్నాను. అప్పు మొత్తం లేదా సరుకు పరిమాణాన్ని వాయిస్‌తో మార్చవచ్చు. అమ్మకాలు, ఖర్చులను ఇంకా సవరించలేరు.',
    language: 'భాష ఎంపిక తెరుస్తున్నాను. పై భాష ఎంపికలో మీ భాషను ఎంచుకోండి.',
    videos: 'మీరు అడిగిన విషయానికి సంబంధించిన వీడియోలను YouTubeలో వెతుకుతున్నాను.',
  },
  ta: {
    message: 'முன்ஷியிடம் கேளுங்கள் திறக்கப்படுகிறது. கேள்வியைத் தட்டச்சு செய்யுங்கள் அல்லது மைக்கைத் தட்டிப் பேசுங்கள்.',
    addRecord: 'முகப்புப் பக்கம் திறக்கப்படுகிறது. விற்பனை, செலவு, கடன் அல்லது வேலைத் பதிவைத் தேர்ந்தெடுத்து விவரங்களை உள்ளிடுங்கள்.',
    addItem: 'பதிவுகள் திறக்கப்படுகின்றன. பொருளைச் சேர்க்க மைக்கைத் தட்டி “add item rice 10 20” என்று சொல்லுங்கள் (பெயர், அளவு, விலை).',
    updateRecord: 'பதிவுகள் திறக்கப்படுகின்றன. கடன் தொகை அல்லது பொருள் அளவை குரல் மூலம் மாற்றலாம். விற்பனை மற்றும் செலவுகளை இப்போது திருத்த முடியாது.',
    language: 'மொழித் தேர்வு திறக்கப்படுகிறது. மேலே உள்ள மொழிப் பட்டியலில் தேர்ந்தெடுக்கவும்.',
    videos: 'நீங்கள் கேட்ட தலைப்புக்கான காணொளிகளை YouTube-ல் தேடுகிறேன்.',
  },
};

const OPEN_ITEMS: Record<Lang, string> = {
  en: 'Open records',
  hi: 'हिसाब खोलें',
  te: 'లెక్కలు తెరవండి',
  ta: 'பதிவுகளைத் திறக்கவும்',
};

const OPEN_HOME: Record<Lang, string> = {
  en: 'Open dashboard',
  hi: 'डैशबोर्ड खोलें',
  te: 'డాష్‌బోర్డ్ తెరవండి',
  ta: 'முகப்பைப் திறக்கவும்',
};

const PROFIT_EXPLANATION: Record<Lang, string> = {
  en: 'Your profit tracker adds sales and loan repayments, then subtracts expenses. Ask “What is my profit this week?” to see your recorded totals.',
  hi: 'आपका मुनाफ़ा हिसाब बिक्री और उधार की वापसी जोड़कर, फिर खर्च घटाकर बनता है। दर्ज आँकड़े देखने के लिए पूछें: “इस हफ्ते मेरा मुनाफ़ा कितना है?”',
  te: 'మీ లాభాల లెక్కలో అమ్మకాలు, తిరిగి వచ్చిన అప్పులు కలిపి ఖర్చులు తీసివేస్తారు. లెక్కలు చూడటానికి “ఈ వారం నా లాభం ఎంత?” అని అడగండి.',
  ta: 'உங்கள் லாபக் கணக்கில் விற்பனையையும் திரும்பப் பெற்ற கடனையும் சேர்த்து செலவைக் கழிக்கிறோம். “இந்த வாரம் என் லாபம் எவ்வளவு?” என்று கேளுங்கள்.',
};

function money(value: number): string {
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(value));
}

function numericValues(text: string): number[] {
  const maps = ['०१२३४५६७८९', '౦౧౨౩౪౫౬౭౮౯', '௦௧௨௩௪௫௬௭௮௯'];
  const normalized = [...text].map((character) => {
    for (const digits of maps) {
      const value = digits.indexOf(character);
      if (value >= 0) return String(value);
    }
    return character;
  }).join('');
  return (normalized.match(/\d+(?:\.\d+)?/g) || []).map(Number).filter(Number.isFinite);
}

function firstTermIndex(text: string, terms: string[]): number {
  const normalized = text.toLowerCase();
  const indexes = terms.map((term) => normalized.indexOf(term.toLowerCase())).filter((index) => index >= 0);
  return indexes.length ? Math.min(...indexes) : -1;
}

function profitReport(stats: Insight, lang: Lang): Answer {
  const sales = `₹${money(stats.sales)}`;
  const expenses = `₹${money(stats.expenses)}`;
  const repayments = `₹${money(stats.loanRepayments)}`;
  const profit = `₹${money(stats.profit)}`;
  const text: Record<Lang, string> = {
    en: `This week: sales ${sales}, loan repayments ${repayments}, expenses ${expenses}, and profit ${profit} (sales plus repayments minus expenses).`,
    hi: `इस हफ्ते: बिक्री ${sales}, उधार की वापसी ${repayments}, खर्च ${expenses}, और मुनाफ़ा ${profit} (बिक्री और वापसी जोड़कर खर्च घटाया)।`,
    te: `ఈ వారం: అమ్మకాలు ${sales}, తిరిగి వచ్చిన అప్పులు ${repayments}, ఖర్చులు ${expenses}, లాభం ${profit} (అమ్మకాలు, తిరిగి వచ్చిన అప్పులు కలిపి ఖర్చులు తీసివేసిన తర్వాత).`,
    ta: `இந்த வாரம்: விற்பனை ${sales}, திரும்பப் பெற்ற கடன் ${repayments}, செலவு ${expenses}, லாபம் ${profit} (விற்பனை மற்றும் திரும்பப் பெற்ற தொகை சேர்த்து செலவைக் கழித்தது).`,
  };
  return { text: text[lang], link: { label: OPEN_PROFIT[lang], tab: 'home' } };
}

type Period = 'today' | 'yesterday' | 'week' | 'lastWeek' | 'month' | 'lastMonth' | 'year' | 'all';

const PERIOD_LABEL: Record<Lang, Record<Period, string>> = {
  en: { today: 'today', yesterday: 'yesterday', week: 'this week', lastWeek: 'last week', month: 'this month', lastMonth: 'last month', year: 'this year', all: 'all time' },
  hi: { today: 'आज', yesterday: 'कल', week: 'इस हफ्ते', lastWeek: 'पिछले हफ्ते', month: 'इस महीने', lastMonth: 'पिछले महीने', year: 'इस साल', all: 'अब तक' },
  te: { today: 'ఈరోజు', yesterday: 'నిన్న', week: 'ఈ వారం', lastWeek: 'గత వారం', month: 'ఈ నెల', lastMonth: 'గత నెల', year: 'ఈ సంవత్సరం', all: 'ఇప్పటివరకు' },
  ta: { today: 'இன்று', yesterday: 'நேற்று', week: 'இந்த வாரம்', lastWeek: 'கடந்த வாரம்', month: 'இந்த மாதம்', lastMonth: 'கடந்த மாதம்', year: 'இந்த ஆண்டு', all: 'இதுவரை' },
};

const NOT_TRACKED: Record<Lang, string> = {
  en: 'This app does not track that information or action yet. I won’t guess or change your records.',
  hi: 'यह जानकारी या काम अभी ऐप में उपलब्ध नहीं है। मैं अनुमान लगाकर आपके रिकॉर्ड नहीं बदलूँगा।',
  te: 'ఈ సమాచారం లేదా పని ఇంకా యాప్‌లో లేదు. ఊహించి మీ రికార్డులను మార్చను.',
  ta: 'இந்தத் தகவல் அல்லது செயல் இன்னும் பயன்பாட்டில் இல்லை. ஊகித்து உங்கள் பதிவுகளை மாற்றமாட்டேன்.',
};

function periodOf(text: string): Period {
  if (has(text, ['last month', 'previous month', 'पिछले महीने', 'గత నెల', 'கடந்த மாதம்'])) return 'lastMonth';
  if (has(text, ['last week', 'previous week', 'पिछले हफ्ते', 'पिछले सप्ताह', 'గత వారం', 'கடந்த வாரம்'])) return 'lastWeek';
  if (has(text, ['yesterday', 'कल', 'నిన్న', 'நேற்று'])) return 'yesterday';
  if (has(text, ['today', 'daily', 'आज', 'ఈరోజు', 'ఈ రోజు', 'இன்று'])) return 'today';
  if (has(text, ['this year', 'इस साल', 'ఈ సంవత్సరం', 'இந்த ஆண்டு'])) return 'year';
  if (has(text, ['this month', 'monthly', 'इस महीने', 'ఈ నెల', 'இந்த மாதம்'])) return 'month';
  if (has(text, ['this week', 'weekly', 'इस हफ्ते', 'इस सप्ताह', 'ఈ వారం', 'இந்த வாரம்'])) return 'week';
  return 'all';
}

function inPeriod(at: string, period: Period, now = new Date()): boolean {
  const date = new Date(at);
  if (!Number.isFinite(date.getTime())) return false;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const recordDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const daysAgo = (today.getTime() - recordDay.getTime()) / 86400000;
  if (period === 'today') return daysAgo === 0;
  if (period === 'yesterday') return daysAgo === 1;
  if (period === 'week') return date <= now && daysAgo < 7;
  if (period === 'lastWeek') return daysAgo >= 7 && daysAgo < 14;
  if (period === 'month') return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
  if (period === 'lastMonth') {
    const previous = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return date.getFullYear() === previous.getFullYear() && date.getMonth() === previous.getMonth();
  }
  if (period === 'year') return date.getFullYear() === now.getFullYear();
  return true;
}

function dateKey(at: string): string {
  const date = new Date(at);
  if (!Number.isFinite(date.getTime())) return '';
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function dateLabel(key: string, lang: Lang): string {
  const date = new Date(`${key}T12:00:00`);
  const locales: Record<Lang, string> = { en: 'en-IN', hi: 'hi-IN', te: 'te-IN', ta: 'ta-IN' };
  return new Intl.DateTimeFormat(locales[lang], { day: 'numeric', month: 'short' }).format(date);
}

function namedEntry<T extends { item: string }>(text: string, entries: T[]): string | null {
  const names = [...new Set(entries.map((entry) => entry.item))].sort((a, b) => b.length - a.length);
  return names.find((name) => has(text, [name])) || null;
}

function answerFromLedger(text: string, lang: Lang, ledger: Ledger): Answer | null {
  const recordsLink = { label: OPEN_RECORDS[lang], tab: 'records' as const };
  const profitLink = { label: OPEN_PROFIT[lang], tab: 'home' as const };
  const period = periodOf(text);
  const sales = ledger.sales.filter((entry) => inPeriod(entry.at, period));
  const expenses = ledger.expenses.filter((entry) => inPeriod(entry.at, period));
  const repayments = (ledger.loanPayments || []).filter((entry) =>
    entry.direction === 'lent' && inPeriod(entry.at, period),
  );
  const salesTotal = sales.reduce((sum, entry) => sum + entry.amount, 0);
  const expenseTotal = expenses.reduce((sum, entry) => sum + entry.amount, 0);
  const repaymentTotal = repayments.reduce((sum, entry) => sum + entry.amount, 0);
  const recordedProfit = salesTotal + repaymentTotal - expenseTotal;
  const noData: Record<Lang, string> = {
    en: `No matching entries are saved for ${PERIOD_LABEL[lang][period]}.`,
    hi: `${PERIOD_LABEL[lang][period]} के लिए ऐसी कोई दर्ज प्रविष्टि नहीं है।`,
    te: `${PERIOD_LABEL[lang][period]}లో సరిపడే నమోదు చేసిన వివరాలు లేవు.`,
    ta: `${PERIOD_LABEL[lang][period]}க்கான பதிவுகள் எதுவும் இல்லை.`,
  };

  if (has(text, ['show my data', 'show all data', 'show data', 'my saved data', 'show my records'])) {
    const salesTotal = ledger.sales.reduce((sum, entry) => sum + entry.amount, 0);
    const expenseTotal = ledger.expenses.reduce((sum, entry) => sum + entry.amount, 0);
    const repaymentTotal = (ledger.loanPayments || [])
      .filter((entry) => entry.direction === 'lent')
      .reduce((sum, entry) => sum + entry.amount, 0);
    const recordedProfit = salesTotal + repaymentTotal - expenseTotal;
    const lent = loanBalance(ledger, undefined, 'lent');
    const borrowed = loanBalance(ledger, undefined, 'borrowed');
    const workTotal = ledger.works.reduce((sum, entry) => sum + entry.wage, 0);
    const dataSummary: Record<Lang, string> = {
      en: `Saved data: sales ₹${money(salesTotal)}, loan repayments ₹${money(repaymentTotal)}, expenses ₹${money(expenseTotal)}, recorded profit/loss ₹${money(recordedProfit)}, credit still owed to you +₹${money(lent)}, loans you still owe −₹${money(borrowed)}, work wages ₹${money(workTotal)}, ${ledger.items.length} stock items, ${ledger.reminders.length} reminders. Cash in hand is not tracked.`,
      hi: `दर्ज हिसाब: बिक्री ₹${money(salesTotal)}, उधार की वापसी ₹${money(repaymentTotal)}, खर्च ₹${money(expenseTotal)}, दर्ज मुनाफ़ा/नुकसान ₹${money(recordedProfit)}, आपको वापस मिलने वाला उधार +₹${money(lent)}, आपको चुकाना बाकी उधार −₹${money(borrowed)}, मज़दूरी ₹${money(workTotal)}, ${ledger.items.length} सामान, ${ledger.reminders.length} याद दिलाने वाले संदेश। हाथ में नकद दर्ज नहीं होता।`,
      te: `నమోదు చేసిన వివరాలు: అమ్మకాలు ₹${money(salesTotal)}, తిరిగి వచ్చిన అప్పులు ₹${money(repaymentTotal)}, ఖర్చులు ₹${money(expenseTotal)}, నమోదు చేసిన లాభం/నష్టం ₹${money(recordedProfit)}, మీకు రావాల్సిన అప్పు +₹${money(lent)}, మీరు చెల్లించాల్సిన అప్పు −₹${money(borrowed)}, కూలీ ₹${money(workTotal)}, ${ledger.items.length} సరుకులు, ${ledger.reminders.length} గుర్తింపులు. చేతిలోని నగదు నిల్వ చేయబడదు.`,
      ta: `பதிவு செய்த விவரங்கள்: விற்பனை ₹${money(salesTotal)}, திரும்பப் பெற்ற கடன் ₹${money(repaymentTotal)}, செலவு ₹${money(expenseTotal)}, பதிவு லாபம்/நட்டம் ₹${money(recordedProfit)}, உங்களுக்கு வரவேண்டிய கடன் +₹${money(lent)}, நீங்கள் செலுத்த வேண்டிய கடன் −₹${money(borrowed)}, கூலி ₹${money(workTotal)}, ${ledger.items.length} பொருட்கள், ${ledger.reminders.length} நினைவூட்டல்கள். கையில் உள்ள பணம் கண்காணிக்கப்படவில்லை.`,
    };
    return { text: dataSummary[lang], link: recordsLink };
  }

  if (has(text, ['show reminders', 'my reminders', 'reminders due', 'reminder list', 'remind me', 'set reminder', 'reminder'])) {
    const reminders = ledger.reminders.slice().sort((a, b) => a.dueAt.localeCompare(b.dueAt));
    if (has(text, ['remind me', 'set reminder'])) {
      const instruction: Record<Lang, string> = {
        en: 'Say: “Remind me to collect 500 from Ramesh in 3 days.” The reminder will be saved here and shown in the app when it is due.',
        hi: 'कहें: “3 दिन बाद रमेश से 500 लेने की याद दिलाना।” याद यहाँ सहेजी जाएगी और समय आने पर ऐप में दिखेगी।',
        te: 'ఇలా చెప్పండి: “3 రోజుల్లో రమేష్ నుండి 500 వసూలు చేయమని గుర్తు చేయి.” గుర్తింపు ఇక్కడ భద్రపడి గడువు వచ్చినప్పుడు యాప్‌లో కనిపిస్తుంది.',
        ta: 'இப்படிச் சொல்லுங்கள்: “3 நாளில் ரமேஷிடம் 500 வசூலிக்க நினைவூட்டு.” நினைவூட்டல் சேமிக்கப்பட்டு நாள் வந்ததும் பயன்பாட்டில் தெரியும்.',
      };
      return { text: instruction[lang], link: recordsLink };
    }
    if (!reminders.length) {
      const none: Record<Lang, string> = {
        en: 'You have no saved collection reminders yet.',
        hi: 'अभी वसूली की कोई याद सहेजी नहीं है।',
        te: 'వసూలు చేయాల్సిన గుర్తింపులు ఇంకా లేవు.',
        ta: 'வசூலிக்க வேண்டிய நினைவூட்டல்கள் எதுவும் இல்லை.',
      };
      return { text: none[lang], link: recordsLink };
    }
    const lines = reminders.slice(0, 5).map((entry) => `${entry.person} ₹${money(entry.amount)} — ${new Date(entry.dueAt).toLocaleDateString(lang === 'en' ? 'en-IN' : `${lang}-IN`)}`).join('; ');
    const heading: Record<Lang, string> = {
      en: 'Collection reminders',
      hi: 'वसूली की यादें',
      te: 'వసూలు గుర్తింపులు',
      ta: 'வசூல் நினைவூட்டல்கள்',
    };
    return { text: `${heading[lang]}: ${lines}.`, link: recordsLink };
  }
  if (has(text, ['invoice', 'invoices', 'bill for', 'audio invoice', 'total bill', 'invoice aloud', 'rahul purchased', 'customer purchased', 'rahul paid', 'purchase history'])) {
    return { text: NOT_TRACKED[lang], link: recordsLink };
  }
  if (has(text, ['undo', 'delete the last transaction', 'cancel the last', 'correct yesterday', 'correct that amount', 'change the purchase amount', 'change quantity', 'wrong sales amount', 'not 300', 'not 10 kg', 'repeat my last transaction', 'forgot to record', 'cancel the last purchase', 'did you record my payment', 'record my payment', 'don t record', 'do not record', 'confirm this transaction'])) {
    return { text: NOT_TRACKED[lang], link: recordsLink };
  }
  if (has(text, ['cash', 'cash in hand', 'cash balance', 'money did i save', 'money have i saved', 'savings', 'spending too much on stock'])) {
    const net = recordedProfit;
    const message: Record<Lang, string> = {
      en: `Recorded sales and loan repayments minus expenses ${PERIOD_LABEL[lang][period]}: ₹${money(net)}. This is not a cash-in-hand balance; opening cash and payment methods are not tracked.`,
      hi: `${PERIOD_LABEL[lang][period]} बिक्री और उधार की वापसी में से खर्च घटाकर ₹${money(net)}। यह हाथ में नकद नहीं है; शुरुआती नकद और भुगतान का तरीका दर्ज नहीं होता।`,
      te: `${PERIOD_LABEL[lang][period]} అమ్మకాలు, తిరిగి వచ్చిన అప్పులు కలిపి ఖర్చులు తీసేస్తే ₹${money(net)}. ఇది చేతిలోని నగదు కాదు; ప్రారంభ నగదు, చెల్లింపు విధానం నమోదు చేయబడవు.`,
      ta: `${PERIOD_LABEL[lang][period]} விற்பனை மற்றும் திரும்பப் பெற்ற கடனில் செலவைக் கழித்தால் ₹${money(net)}. இது கையில் உள்ள பணம் அல்ல; தொடக்க இருப்பும் பணம் செலுத்திய முறையும் பதிவு செய்யப்படவில்லை.`,
    };
    return { text: message[lang], link: profitLink };
  }
  if (has(text, ['attendance', 'who was absent', 'workers were absent', 'workers currently registered', 'who are my regular customers', 'regular customers', 'customers purchased'])) {
    const message: Record<Lang, string> = {
      en: 'Worker names and attendance are not saved, so I cannot identify who was absent. I can only count work entries and wages.',
      hi: 'कामगारों के नाम और हाज़िरी दर्ज नहीं होते, इसलिए कौन अनुपस्थित था यह नहीं बता सकता। मैं केवल काम की प्रविष्टियाँ और मज़दूरी गिन सकता हूँ।',
      te: 'కార్మికుల పేర్లు, హాజరు నమోదు కావు కాబట్టి ఎవరు రాలేదో చెప్పలేను. పని నమోదులు, కూలీ మొత్తాలను మాత్రమే లెక్కించగలను.',
      ta: 'தொழிலாளர் பெயர்களும் வருகையும் பதிவு செய்யப்படுவதில்லை; அதனால் யார் வரவில்லை என்று சொல்ல முடியாது. வேலைப் பதிவுகளையும் கூலியையும் மட்டுமே கணக்கிட முடியும்.',
    };
    return { text: message[lang], link: recordsLink };
  }
  if (has(text, ['acres', 'acre of land', 'yield', 'harvested last season', 'harvest last season', 'crop production', 'compare this season', 'when should i harvest', 'days since planting', 'crop most profitable', 'most profitable item'])) {
    return { text: NOT_TRACKED[lang], link: { label: OPEN_LESSONS[lang], tab: 'learn' } };
  }
  if (has(text, ['expired products', 'products have expired', 'damaged two oil packets', 'damaged oil packets'])) {
    return { text: NOT_TRACKED[lang], link: recordsLink };
  }
  if (has(text, ['salary do i owe', 'salary owe', 'wage owe', 'pay each worker', 'ramesh work', 'ramesh worked', 'payments this month and last month', 'payment for ramesh', 'wage statement', 'generate wage statement', 'did i pay suresh', 'pay suresh', 'pay ramesh'])) {
    const message: Record<Lang, string> = {
      en: 'Work wages are saved without worker names, so I cannot calculate what is owed to Ramesh. Attendance and named wage records are not tracked yet.',
      hi: 'काम की मज़दूरी कामगार के नाम के बिना दर्ज होती है, इसलिए रमेश की बाकी रकम नहीं बता सकता। नाम और हाज़िरी अभी दर्ज नहीं होते।',
      te: 'పని కూలీ కార్మికుడి పేరుతో నమోదు కావడం లేదు కాబట్టి రమేష్‌కు ఎంత బాకీ ఉందో చెప్పలేను. పేర్లు, హాజరు ఇంకా నమోదు కావు.',
      ta: 'வேலைக்கான கூலி தொழிலாளர் பெயருடன் சேமிக்கப்படவில்லை; எனவே ரமேஷுக்கு எவ்வளவு பாக்கி என்று கணக்கிட முடியாது. பெயரும் வருகையும் இன்னும் பதிவு செய்யப்படவில்லை.',
    };
    return { text: message[lang], link: recordsLink };
  }
  if (has(text, ['add user', 'add users', 'create user', 'create users', 'add customer', 'add customers', 'new user', 'new users'])) {
    const message: Record<Lang, string> = {
      en: 'To create another login, sign out and choose Sign up. To record a person in your book, say “loan Ramesh 500 rice” or “borrowed 500 from Ramesh.”',
      hi: 'दूसरा लॉगिन बनाने के लिए बाहर जाकर Sign up चुनें। किसी व्यक्ति का उधार दर्ज करने के लिए उसका नाम और रकम बोलें।',
      te: 'మరొక లాగిన్ కోసం సైన్ అవుట్ చేసి Sign up ఎంచుకోండి. వ్యక్తి అప్పు నమోదు చేయడానికి పేరు, మొత్తం చెప్పండి.',
      ta: 'மற்றொரு உள்நுழைவை உருவாக்க வெளியேறி Sign up என்பதைத் தேர்ந்தெடுக்கவும். ஒருவரின் கடனைப் பதிவு செய்ய பெயரையும் தொகையையும் சொல்லுங்கள்.',
    };
    return { text: message[lang] };
  }
  if (has(text, ['how do i record a purchase', 'record a purchase', 'purchase entry'])) {
    const message: Record<Lang, string> = {
      en: 'Say “Bought rice for 300 rupees.” I will save it as an expense. It does not change stock quantity.',
      hi: 'कहें: “चावल 300 रुपये में खरीदा।” यह खर्च के रूप में दर्ज होगा; सामान की मात्रा नहीं बदलेगी।',
      te: '“బియ్యం 300 రూపాయలకు కొన్నాను” అని చెప్పండి. ఇది ఖర్చుగా నమోదవుతుంది; నిల్వ పరిమాణం మారదు.',
      ta: '“அரிசி 300 ரூபாய்க்கு வாங்கினேன்” என்று சொல்லுங்கள். இது செலவாகப் பதிவாகும்; இருப்பு அளவு மாறாது.',
    };
    return { text: message[lang], link: recordsLink };
  }
  if (has(text, ['how do i record money i borrowed', 'how do i record borrowed money', 'record money i borrowed'])) {
    const message: Record<Lang, string> = {
      en: 'Say “Borrowed 500 rupees from Ramesh.” I will save it separately from credit you give to customers.',
      hi: 'कहें: “रमेश से 500 रुपये उधार लिए।” यह ग्राहकों को दिए उधार से अलग दर्ज होगा।',
      te: '“రమేష్ నుండి 500 రూపాయలు అప్పు తీసుకున్నాను” అని చెప్పండి. ఇది మీరు ఇచ్చిన అప్పుల నుండి వేరుగా నమోదవుతుంది.',
      ta: '“ரமேஷிடம் 500 ரூபாய் கடன் வாங்கினேன்” என்று சொல்லுங்கள். வாடிக்கையாளர்களுக்கு கொடுத்த கடனிலிருந்து தனியாகப் பதிவு செய்வேன்.',
    };
    return { text: message[lang], link: recordsLink };
  }
  if (has(text, ['how do i record a loan repayment', 'record a loan repayment', 'how to repay a loan', 'उधार वापस कैसे दर्ज', 'लिया हुआ उधार कैसे लौटाऊँ', 'తిరిగి చెల్లించిన అప్పు', 'తిరిగి చెల్లించిన అప్పును ఎలా నమోదు చేయాలి', 'అప్పు ఎలా తిరిగి చెల్లించాలి', 'கடனைத் திருப்பிச் செலுத்தியதை', 'கடனை எப்படி திருப்பிச் செலுத்த'])) {
    const message: Record<Lang, string> = {
      en: 'Say “returned 200 to Ramesh” when you repay money you borrowed, or “Ramesh returned 200” when someone repays you. I will reduce only that person’s matching loan balance.',
      hi: 'अपना लिया उधार चुकाने पर कहें “रमेश को 200 रुपये वापस किए”; किसी ने आपको लौटाया हो तो कहें “रमेश से 200 रुपये वापस मिले।” उसी व्यक्ति का बाकी हिसाब घटेगा।',
      te: 'మీరు తీసుకున్న అప్పు చెల్లిస్తే “రమేష్‌కు 200 రూపాయలు తిరిగి ఇచ్చాను” అని చెప్పండి; మీకు తిరిగి చెల్లిస్తే “రమేష్ నుండి 200 రూపాయలు తిరిగి వచ్చాయి” అని చెప్పండి. ఆ వ్యక్తి అప్పు మాత్రమే తగ్గుతుంది.',
      ta: 'நீங்கள் வாங்கிய கடனைச் செலுத்த “ரமேஷுக்கு 200 ரூபாய் திருப்பிக் கொடுத்தேன்” என்றும், ஒருவர் உங்களுக்குத் திருப்பிச் செலுத்தினால் “ரமேஷிடமிருந்து 200 ரூபாய் திரும்பப் பெற்றேன்” என்றும் சொல்லுங்கள். அந்த நபரின் நிலுவை மட்டும் குறையும்.',
    };
    return { text: message[lang], link: recordsLink };
  }
  if (has(text, ['received from']) && !has(text, ['received loan', 'borrowed', 'loan'])) {
    const message: Record<Lang, string> = {
      en: 'Was that borrowed money or a customer payment? Say “borrowed 500 from Ramesh” for a loan, or record a sale/expense for ordinary business cash. I will not guess the category.',
      hi: 'क्या यह उधार लिया पैसा था या ग्राहक का भुगतान? उधार के लिए “रमेश से 500 उधार लिए” कहें; सामान्य लेन-देन के लिए बिक्री या खर्च दर्ज करें।',
      te: 'అది అప్పుగా తీసుకున్న డబ్బా, కస్టమర్ చెల్లింపా? అప్పు కోసం “రమేష్ నుండి 500 అప్పు తీసుకున్నాను” అని చెప్పండి; సాధారణ లావాదేవీకి అమ్మకం లేదా ఖర్చు నమోదు చేయండి.',
      ta: 'அது கடனாகப் பெற்ற பணமா அல்லது வாடிக்கையாளர் பணமா? கடனுக்கு “ரமேஷிடம் 500 கடன் வாங்கினேன்” என்று சொல்லுங்கள்; வழக்கமான பணப் பரிவர்த்தனைக்கு விற்பனை அல்லது செலவைப் பதிவு செய்யுங்கள்.',
    };
    return { text: message[lang], link: recordsLink };
  }
  if (has(text, ['add cash', 'record cash', 'normal cash', 'cash entry', 'how do i add cash'])) {
    const message: Record<Lang, string> = {
      en: 'Record ordinary business money as “Sold rice for 250 rupees” for income or “Bought rice for 300 rupees” for a cost. A true cash-in-hand balance needs an opening balance, which is not stored yet.',
      hi: 'आमदनी के लिए बिक्री और खर्च के लिए खरीद दर्ज करें। हाथ में नकद का सही हिसाब रखने के लिए शुरुआती नकद राशि चाहिए, जो अभी दर्ज नहीं होती।',
      te: 'ఆదాయానికి అమ్మకం, ఖర్చుకు కొనుగోలు నమోదు చేయండి. చేతిలోని నగదు నిల్వ లెక్కించడానికి ప్రారంభ నగదు అవసరం; అది ఇంకా నమోదు చేయబడదు.',
      ta: 'வருமானத்திற்கு விற்பனையையும் செலவிற்கு வாங்கியதையும் பதிவு செய்யுங்கள். கையில் உள்ள பணத்தை கணக்கிட தொடக்க இருப்பு தேவை; அது இன்னும் சேமிக்கப்படவில்லை.',
    };
    return { text: message[lang], link: recordsLink };
  }
  if (has(text, ['overtime', 'fertilizer did i use', 'fertiliser did i use', 'use more fertilizer', 'use more fertiliser', 'fertilizer this season', 'fertiliser this season', 'pesticide did i purchase', 'last apply pesticide', 'damaged products', 'how much fertilizer did i use', 'how much fertiliser did i use', 'how much pesticide did i purchase', 'invested in stock', 'purchase rice this month', 'last purchase rice', 'did i purchase'])) {
    return { text: NOT_TRACKED[lang], link: recordsLink };
  }
  if (has(text, ['speak slowly', 'speak more slowly', 'talk slowly', 'slow down'])) {
    const message: Record<Lang, string> = {
      en: 'Sure. I will speak more slowly.',
      hi: 'ठीक है। मैं धीरे बोलूँगा।',
      te: 'సరే. నేను నెమ్మదిగా మాట్లాడతాను.',
      ta: 'சரி. மெதுவாகப் பேசுகிறேன்.',
    };
    return { text: message[lang] };
  }
  if (has(text, ['repeat what you just said', 'repeat what you said', 'stop speaking', 'stop talking', 'what did i say just now', 'understand my amount', 'recognize my voice', 'recognise my voice', 'increase your speaking speed', 'decrease your speaking speed'])) {
    return { text: NOT_TRACKED[lang], link: { label: OPEN_CHAT[lang], tab: 'help' } };
  }
  if (has(text, ['is my information saved', 'is my data saved', 'is this saved', 'transaction saved'])) {
    const saved: Record<Lang, string> = {
      en: 'Your records are saved in this browser on this device.',
      hi: 'आपके रिकॉर्ड इस डिवाइस के ब्राउज़र में सहेजे जाते हैं।',
      te: 'మీ రికార్డులు ఈ పరికరంలోని బ్రౌజర్‌లో భద్రపరచబడతాయి.',
      ta: 'உங்கள் பதிவுகள் இந்தச் சாதனத்தின் உலாவியில் சேமிக்கப்படுகின்றன.',
    };
    return { text: saved[lang], link: recordsLink };
  }
  if (has(text, ['profit margin', 'highest profit margin', 'product gives me the highest profit', 'product gives me the lowest profit', 'product is causing me a loss'])) {
    return { text: NOT_TRACKED[lang], link: profitLink };
  }

  if (has(text, ['how much did i spend on labour', 'how much did i spend on labor', 'labour cost', 'labor cost', 'labour expenditure', 'labor expenditure', 'spent on labour', 'spent on labor', 'worker salaries', 'salary paid', 'paid workers', 'pay workers', 'how many workers worked', 'workers', 'wages', 'wage'])) {
    const works = ledger.works.filter((entry) => inPeriod(entry.at, period));
    const unpaid = works.filter((entry) => !entry.paid);
    const paid = works.filter((entry) => entry.paid);
    if (has(text, ['compare'])) {
      const current: Period = period === 'lastMonth' ? 'month' : period === 'lastWeek' || period === 'all' ? 'week' : period;
      const previous: Period = current === 'month' ? 'lastMonth' : current === 'today' ? 'yesterday' : 'lastWeek';
      const totalFor = (which: Period) => ledger.works
        .filter((entry) => inPeriod(entry.at, which))
        .filter((entry) => has(text, ['pending', 'owe', 'unpaid']) ? !entry.paid : has(text, ['paid', 'pay workers']) ? entry.paid : true)
        .reduce((sum, entry) => sum + entry.wage, 0);
      return { text: `Recorded labour payments: ${PERIOD_LABEL[lang][current]} ₹${money(totalFor(current))}, ${PERIOD_LABEL[lang][previous]} ₹${money(totalFor(previous))}.`, link: recordsLink };
    }
    const sum = has(text, ['pending', 'owe', 'unpaid'])
      ? unpaid.reduce((total, entry) => total + entry.wage, 0)
      : has(text, ['paid', 'pay workers'])
        ? paid.reduce((total, entry) => total + entry.wage, 0)
        : works.reduce((total, entry) => total + entry.wage, 0);
    if (has(text, ['how many workers worked'])) {
      return { text: `There are ${works.length} work record(s) ${PERIOD_LABEL[lang][period]}; individual worker identities are not recorded.`, link: recordsLink };
    }
    if (!works.length) return { text: noData[lang], link: recordsLink };
    if (has(text, ['how much did i spend on labour', 'how much did i spend on labor', 'spent on labour', 'spent on labor', 'labour cost', 'labor cost', 'labour expenditure', 'labor expenditure'])) {
      const total = works.reduce((sum, entry) => sum + entry.wage, 0);
      const paidTotal = paid.reduce((sum, entry) => sum + entry.wage, 0);
      const unpaidTotal = unpaid.reduce((sum, entry) => sum + entry.wage, 0);
      return {
        text: `Labour wages ${PERIOD_LABEL[lang][period]}: ₹${money(total)} total, ₹${money(paidTotal)} paid and ₹${money(unpaidTotal)} still owed.`,
        link: recordsLink,
      };
    }
    const messages: Record<Lang, string> = {
      en: `${has(text, ['pending', 'owe', 'unpaid']) ? 'Unpaid wages' : 'Recorded wages'} ${PERIOD_LABEL[lang][period]}: ₹${money(sum)} across ${works.length} work record(s). Worker names and attendance are not stored.`,
      hi: `${PERIOD_LABEL[lang][period]} ${has(text, ['pending', 'owe', 'unpaid']) ? 'बाकी मज़दूरी' : 'दर्ज मज़दूरी'}: ₹${money(sum)}, ${works.length} काम की प्रविष्टियाँ। कामगारों के नाम और हाज़िरी दर्ज नहीं होते।`,
      te: `${PERIOD_LABEL[lang][period]} ${has(text, ['pending', 'owe', 'unpaid']) ? 'బాకీ కూలీ' : 'నమోదు చేసిన కూలీ'}: ₹${money(sum)}, ${works.length} పని నమోదు. కార్మికుల పేర్లు, హాజరు నిల్వ చేయబడవు.`,
      ta: `${PERIOD_LABEL[lang][period]} ${has(text, ['pending', 'owe', 'unpaid']) ? 'நிலுவை கூலி' : 'பதிவு செய்த கூலி'}: ₹${money(sum)}, ${works.length} வேலைப் பதிவுகள். தொழிலாளர் பெயர், வருகை சேமிக்கப்படவில்லை.`,
    };
    return { text: messages[lang], link: recordsLink };
  }

  if (has(text, ['crops am i currently growing', 'crop am i currently growing', 'crops currently growing', 'currently growing', 'crops are ready for harvesting', 'ready for harvesting', 'when did i plant'])) {
    if (has(text, ['when did i plant'])) {
      const crop = ledger.crops.find((entry) => has(text, [entry.name]));
      if (!crop) return { text: noData[lang], link: recordsLink };
      return {
        text: `${crop.name} was added to the crop records on ${dateLabel(dateKey(crop.at), lang)}. The actual planting date is not stored.`,
        link: recordsLink,
      };
    }
    const crops = ledger.crops.filter((crop) => !has(text, ['ready']) || crop.stage === 'harvest');
    if (!crops.length) return { text: noData[lang], link: recordsLink };
    const names = crops.map((crop) => `${crop.name} (${crop.stage})`).join(', ');
    const message: Record<Lang, string> = {
      en: `Saved crop records: ${names}. Their record dates are not necessarily planting dates.`,
      hi: `दर्ज फसलें: ${names}। दर्ज तारीखें ज़रूरी नहीं कि बुवाई की तारीख हों।`,
      te: `నమోదు చేసిన పంటలు: ${names}. నమోదు తేదీలు విత్తిన తేదీలు కాకపోవచ్చు.`,
      ta: `பதிவு செய்யப்பட்ட பயிர்கள்: ${names}. பதிவு தேதி விதைத்த தேதியாக இருக்க வேண்டியதில்லை.`,
    };
    return { text: message[lang], link: recordsLink };
  }

  if (has(text, ['highest earning day', 'highest sales day', 'which day had the highest sales', 'which day had highest sales', 'best day', 'lowest earning day'])) {
    const totals = new Map<string, number>();
    for (const entry of sales) {
      const key = dateKey(entry.at);
      if (key) totals.set(key, (totals.get(key) || 0) + entry.amount);
    }
    const days = [...totals.entries()].sort((a, b) => a[1] - b[1]);
    if (!days.length) return { text: noData[lang], link: profitLink };
    const lowest = has(text, ['lowest']);
    const [day, value] = lowest ? days[0] : days[days.length - 1];
    return { text: `${lowest ? 'Lowest' : 'Highest'} recorded sales day: ${dateLabel(day, lang)}, ₹${money(value)}.`, link: profitLink };
  }

  if (has(text, ['best-selling product', 'sold the most', 'sold most', 'sold the least', 'sold least', 'which product sold', 'sell more'])) {
    const totals = new Map<string, number>();
    for (const entry of sales) totals.set(entry.item, (totals.get(entry.item) || 0) + entry.amount);
    const products = [...totals.entries()].sort((a, b) => a[1] - b[1]);
    if (!products.length) return { text: noData[lang], link: recordsLink };
    const least = has(text, ['least']);
    const [item, amount] = least ? products[0] : products[products.length - 1];
    return {
      text: `${least ? 'Lowest' : 'Top'} recorded seller ${PERIOD_LABEL[lang][period]}: ${item}, ₹${money(amount)} in sales amount. Unit counts are not stored.`,
      link: recordsLink,
    };
  }

  if (has(text, ['highest sales amount', 'highest sale amount', 'highest sales', 'highest earning transaction'])) {
    const highest = sales.slice().sort((a, b) => b.amount - a.amount)[0];
    if (!highest) return { text: noData[lang], link: recordsLink };
    return { text: `${highest.item}: ₹${money(highest.amount)}.`, link: recordsLink };
  }

  if (has(text, ['biggest expense', 'largest expense', 'spending the most', 'spending most money', 'reduce expenses'])) {
    const totals = new Map<string, number>();
    for (const entry of expenses) totals.set(entry.item, (totals.get(entry.item) || 0) + entry.amount);
    const highest = [...totals.entries()].sort((a, b) => b[1] - a[1])[0];
    if (!highest) return { text: noData[lang], link: recordsLink };
    return { text: `Largest recorded expense category ${PERIOD_LABEL[lang][period]}: ${highest[0]}, ₹${money(highest[1])}.`, link: recordsLink };
  }

  if (has(text, ['highest profit month', 'month had the highest profit'])) {
    const months = new Map<string, number>();
    for (const entry of ledger.sales) {
      const month = dateKey(entry.at).slice(0, 7);
      if (month) months.set(month, (months.get(month) || 0) + entry.amount);
    }
    for (const entry of ledger.expenses) {
      const month = dateKey(entry.at).slice(0, 7);
      if (month) months.set(month, (months.get(month) || 0) - entry.amount);
    }
    for (const entry of ledger.loanPayments || []) {
      const month = dateKey(entry.at).slice(0, 7);
      if (entry.direction === 'lent' && month) months.set(month, (months.get(month) || 0) + entry.amount);
    }
    const highest = [...months.entries()].sort((a, b) => b[1] - a[1])[0];
    if (!highest) return { text: noData[lang], link: profitLink };
    return { text: `Highest recorded profit month: ${highest[0]}, ₹${money(highest[1])}.`, link: profitLink };
  }

  if (has(text, ['average daily income', 'average daily earnings'])) {
    const byDay = new Map<string, number>();
    for (const entry of sales) {
      const day = dateKey(entry.at);
      if (day) byDay.set(day, (byDay.get(day) || 0) + entry.amount);
    }
    if (!byDay.size) return { text: noData[lang], link: profitLink };
    const average = [...byDay.values()].reduce((sum, amount) => sum + amount, 0) / byDay.size;
    return { text: `Average recorded sales per day with sales ${PERIOD_LABEL[lang][period]}: ₹${money(average)}.`, link: profitLink };
  }

  if (has(text, ['how much rice stock', 'how many sugar', 'stock remaining', 'how many oil', 'out of stock', 'reorder', 'highest stock', 'complete inventory', 'total stock value', 'purchase price', 'selling price', 'products are running out', 'expired'])) {
    if (has(text, ['purchased this month', 'last purchase', 'expired', 'invested in stock', 'damaged', 'stock did i sell'])) {
      return { text: NOT_TRACKED[lang], link: recordsLink };
    }
    if (has(text, ['total stock value'])) {
      if (!ledger.items.length) return { text: noData[lang], link: recordsLink };
      const value = ledger.items.reduce((sum, item) => sum + item.qty * item.price, 0);
      return {
        text: lang === 'en'
          ? `Current stock at listed item prices is about ₹${money(value)}; purchase cost is not stored separately.`
          : lang === 'hi'
            ? `दर्ज वस्तु कीमतों पर मौजूदा सामान लगभग ₹${money(value)} का है; खरीद लागत अलग से दर्ज नहीं होती।`
            : lang === 'te'
              ? `నమోదు చేసిన వస్తువు ధరల ప్రకారం ప్రస్తుత సరుకు విలువ సుమారు ₹${money(value)}; కొనుగోలు ఖర్చు వేరుగా లేదు.`
              : `பதிவு செய்யப்பட்ட பொருள் விலையில் தற்போதைய இருப்பு சுமார் ₹${money(value)}; கொள்முதல் செலவு தனியாக இல்லை.`,
        link: recordsLink,
      };
    }
    const itemName = ledger.items.map((entry) => entry.name).sort((a, b) => b.length - a.length).find((name) => has(text, [name]))
      || ['rice', 'sugar', 'oil', 'wheat', 'paddy', 'tomato', 'fertilizer', 'fertiliser', 'pesticide', 'salt', 'flour'].find((name) => has(text, [name]))
      || null;
    const item = itemName ? ledger.items.find((entry) => entry.name === itemName) : undefined;
    if (item) {
      if (has(text, ['purchase price'])) {
        return { text: `${item.name}: listed price ₹${money(item.price)}. Purchase cost is not stored separately from this price.`, link: recordsLink };
      }
      const message: Record<Lang, string> = {
        en: `${item.name}: ${item.qty} in stock; listed price ₹${money(item.price)} per item.`,
        hi: `${item.name}: ${item.qty} सामान बाकी; दर्ज कीमत ₹${money(item.price)} प्रति वस्तु।`,
        te: `${item.name}: ${item.qty} నిల్వ ఉంది; నమోదు చేసిన ధర ఒక్కటికి ₹${money(item.price)}.`,
        ta: `${item.name}: ${item.qty} இருப்பில் உள்ளது; பதிவு விலை ஒன்றுக்கு ₹${money(item.price)}.`,
      };
      return { text: message[lang], link: recordsLink };
    }
    if (itemName) return { text: noData[lang], link: recordsLink };
    if (!ledger.items.length) return { text: noData[lang], link: recordsLink };
    const items = ledger.items.slice().sort((a, b) => a.qty - b.qty);
    const fullInventory = has(text, ['complete inventory']);
    const outOfStock = has(text, ['out of stock']);
    const highestStock = has(text, ['highest stock']);
    const display = fullInventory
      ? items
      : outOfStock
        ? items.filter((entry) => entry.qty === 0)
        : highestStock
          ? items.slice(-1)
          : items.slice(0, 5);
    const message: Record<Lang, string> = {
      en: display.length ? `${fullInventory ? 'Inventory' : outOfStock ? 'Out of stock' : highestStock ? 'Highest recorded stock' : 'Lowest recorded stock'}: ${display.map((entry) => `${entry.name} (${entry.qty})`).join(', ')}.` : 'No items are recorded as out of stock.',
      hi: display.length ? `${fullInventory ? 'सामान' : outOfStock ? 'स्टॉक खत्म' : highestStock ? 'सबसे अधिक दर्ज स्टॉक' : 'सबसे कम दर्ज स्टॉक'}: ${display.map((entry) => `${entry.name} (${entry.qty})`).join(', ')}।` : 'किसी सामान का स्टॉक खत्म दर्ज नहीं है।',
      te: display.length ? `${fullInventory ? 'నిల్వ వివరాలు' : outOfStock ? 'నిల్వ లేని వస్తువులు' : highestStock ? 'అత్యధిక నమోదు చేసిన నిల్వ' : 'తక్కువ నమోదు చేసిన నిల్వ'}: ${display.map((entry) => `${entry.name} (${entry.qty})`).join(', ')}.` : 'నిల్వ లేనివిగా నమోదు చేసిన వస్తువులు లేవు.',
      ta: display.length ? `${fullInventory ? 'சரக்கு விவரங்கள்' : outOfStock ? 'இருப்பு இல்லாத பொருட்கள்' : highestStock ? 'அதிக பதிவு இருப்பு' : 'குறைவான பதிவு இருப்பு'}: ${display.map((entry) => `${entry.name} (${entry.qty})`).join(', ')}.` : 'இருப்பு இல்லாததாகப் பதிவு செய்யப்பட்ட பொருட்கள் இல்லை.',
    };
    return { text: message[lang], link: recordsLink };
  }

  if (has(text, ['show my loans', 'show loans', 'list loans', 'loan summary', 'मेरा उधार', 'मेरे उधार', 'उधार का हिसाब', 'నా అప్పు', 'అప్పుల వివరాలు', 'என் கடன்', 'கடன் விவரம்'])) {
    const lent = loanBalance(ledger, undefined, 'lent');
    const borrowed = loanBalance(ledger, undefined, 'borrowed');
    const formatBalances = (direction: 'lent' | 'borrowed') => outstandingLoanContacts(ledger)
      .filter((contact) => contact.direction === direction)
      .map((contact) => `${contact.person} ₹${money(loanBalance(ledger, contact.person, direction))}`)
      .join(', ');
    const lentPeople = formatBalances('lent');
    const borrowedPeople = formatBalances('borrowed');
    const message: Record<Lang, string> = {
      en: `Total still owed to you: +₹${money(lent)}${lentPeople ? ` (${lentPeople})` : ''}. Total still owed by you: −₹${money(borrowed)}${borrowedPeople ? ` (${borrowedPeople})` : ''}.`,
      hi: `आपको कुल वापस मिलने वाला उधार: +₹${money(lent)}${lentPeople ? ` (${lentPeople})` : ''}। आपको कुल चुकाना बाकी: −₹${money(borrowed)}${borrowedPeople ? ` (${borrowedPeople})` : ''}।`,
      te: `మీకు మొత్తం రావాల్సిన అప్పు: +₹${money(lent)}${lentPeople ? ` (${lentPeople})` : ''}. మీరు మొత్తం చెల్లించాల్సిన అప్పు: −₹${money(borrowed)}${borrowedPeople ? ` (${borrowedPeople})` : ''}.`,
      ta: `உங்களுக்கு மொத்தம் வரவேண்டிய கடன்: +₹${money(lent)}${lentPeople ? ` (${lentPeople})` : ''}. நீங்கள் மொத்தம் செலுத்த வேண்டிய கடன்: −₹${money(borrowed)}${borrowedPeople ? ` (${borrowedPeople})` : ''}.`,
    };
    return { text: message[lang], link: recordsLink };
  }
  if (has(text, [
    'who owes me', 'people owe me', 'owe me the most', 'who do i owe', 'how much do i owe', 'how much did i borrow', 'borrow from', 'still owe', 'loan balance', 'remaining loan', 'borrowed from', 'borrowed', 'received loan', 'received a loan', 'who did i borrow from', 'lend to', 'lent to', 'my borrowed loans', 'pending payment', 'pending payments', 'pending from customers', 'pending from customer', 'outstanding credit', 'credit records', 'credit did i give', 'credit have i collected', 'paid today', 'last make a payment', 'not paid', 'overdue', 'more than 30 days', 'balance does', 'how much does',
    'उधार वापस', 'कितना देना है', 'कितना बाकी है', 'किससे उधार', 'उधार किसने', 'வாங்கிய கடன்', 'திருப்பிச் செலுத்த', 'எவ்வளவு பாக்கி', 'ఎంత అప్పు', 'తిరిగి చెల్లించ', 'ఎంత బాకీ',
  ])) {
    if (has(text, ['collected', 'paid today', 'last make a payment', 'not paid', 'overdue', 'more than 30 days'])) return { text: NOT_TRACKED[lang], link: recordsLink };
    if (has(text, ['pending payments', 'pending payment', 'pending from customers', 'pending from customer'])) {
      const credit = loanBalance(ledger, undefined, 'lent');
      const borrowed = loanBalance(ledger, undefined, 'borrowed');
      const wages = ledger.works.filter((entry) => !entry.paid).reduce((sum, entry) => sum + entry.wage, 0);
      const message: Record<Lang, string> = {
        en: `Still owed to you: +₹${money(credit)}. Still owed by you: −₹${money(borrowed)}. Unpaid work: ₹${money(wages)}.`,
        hi: `आपको वापस मिलने वाला उधार: +₹${money(credit)}। आपको चुकाना बाकी: −₹${money(borrowed)}। बाकी मज़दूरी: ₹${money(wages)}।`,
        te: `మీకు రావాల్సిన అప్పు: +₹${money(credit)}. మీరు చెల్లించాల్సిన అప్పు: −₹${money(borrowed)}. బాకీ కూలీ: ₹${money(wages)}.`,
        ta: `உங்களுக்கு வரவேண்டிய கடன்: +₹${money(credit)}. நீங்கள் செலுத்த வேண்டிய கடன்: −₹${money(borrowed)}. நிலுவை கூலி: ₹${money(wages)}.`,
      };
      return { text: message[lang], link: recordsLink };
    }
    const direction = has(text, ['borrow', 'borrowed', 'who do i owe', 'how much do i owe', 'how much did i borrow', 'still owe', 'received loan', 'received a loan', 'किससे उधार लिया', 'मुझे देना है', 'उधार लिया', 'வாங்கிய கடன்', 'வாங்கினேன்', 'நான் வாங்கிய', 'నేను తీసుకున్న అప్పు', 'తీసుకున్న అప్పు']) ? 'borrowed' : 'lent';
    const matchingLoans = ledger.loans.filter((entry) =>
      (entry.direction || 'lent') === direction && has(text, [entry.person]),
    );
    const person = matchingLoans[0];
    if (person) {
      const amount = loanBalance(ledger, person.person, direction);
      const message: Record<Lang, string> = direction === 'borrowed'
        ? {
            en: `Your loan balance with ${person.person} is −₹${money(amount)}; you still owe them.`,
            hi: `${person.person} के साथ आपका उधार शेष −₹${money(amount)} है; आपको चुकाना बाकी है।`,
            te: `${person.person}తో మీ అప్పు నిల్వ −₹${money(amount)}; మీరు ఇంకా చెల్లించాలి.`,
            ta: `${person.person} உடனான உங்கள் கடன் இருப்பு −₹${money(amount)}; நீங்கள் இன்னும் செலுத்த வேண்டும்.`,
          }
        : {
            en: `Your loan balance with ${person.person} is +₹${money(amount)}; they still owe you.`,
            hi: `${person.person} के साथ आपका उधार शेष +₹${money(amount)} है; उनसे लेना बाकी है।`,
            te: `${person.person}తో మీ అప్పు నిల్వ +₹${money(amount)}; వారు మీకు ఇంకా చెల్లించాలి.`,
            ta: `${person.person} உடனான உங்கள் கடன் இருப்பு +₹${money(amount)}; அவர்கள் இன்னும் தர வேண்டும்.`,
          };
      return { text: message[lang], link: recordsLink };
    }
    const requestedPerson = text.match(/\b(?:does|for|from|to|give|gave|owe)\s+([a-z][a-z'-]*)/i)?.[1];
    if (requestedPerson) {
      const missingRelation = direction === 'borrowed' ? 'borrowing' : 'credit';
      const message: Record<Lang, string> = {
        en: `No ${missingRelation} record found for ${requestedPerson}.`,
        hi: `${requestedPerson} के लिए कोई उधार रिकॉर्ड नहीं मिला।`,
        te: `${requestedPerson} కోసం అప్పు నమోదు లేదు.`,
        ta: `${requestedPerson}க்கான கடன் பதிவு இல்லை.`,
      };
      return { text: message[lang], link: recordsLink };
    }
    const totals = new Map<string, number>();
    for (const personName of new Set(ledger.loans.filter((entry) => (entry.direction || 'lent') === direction).map((entry) => entry.person))) {
      const balance = loanBalance(ledger, personName, direction);
      if (balance > 0) totals.set(personName, balance);
    }
    const customers = [...totals.entries()].sort((a, b) => b[1] - a[1]);
    if (!customers.length) return { text: noData[lang], link: recordsLink };
    const total = customers.reduce((sum, [, amount]) => sum + amount, 0);
    const sign = direction === 'borrowed' ? '−' : '+';
    const names = customers.slice(0, 5).map(([name, amount]) => `${name} ${sign}₹${money(amount)}`).join(', ');
    const label: Record<Lang, string> = {
      en: direction === 'borrowed' ? 'Remaining loans you owe' : 'Remaining credit owed to you',
      hi: direction === 'borrowed' ? 'आपको चुकाना बाकी उधार' : 'आपको वापस मिलने वाला उधार',
      te: direction === 'borrowed' ? 'మీరు చెల్లించాల్సిన అప్పు' : 'మీకు రావాల్సిన అప్పు',
      ta: direction === 'borrowed' ? 'நீங்கள் செலுத்த வேண்டிய கடன்' : 'உங்களுக்கு வரவேண்டிய கடன்',
    };
    const sentence: Record<Lang, string> = {
      en: `${label[lang]}: ${sign}₹${money(total)}. ${names}.`,
      hi: `${label[lang]}: ${sign}₹${money(total)}। ${names}।`,
      te: `${label[lang]}: ${sign}₹${money(total)}. ${names}.`,
      ta: `${label[lang]}: ${sign}₹${money(total)}. ${names}.`,
    };
    return { text: sentence[lang], link: recordsLink };
  }

  if (has(text, ['last five transactions', 'latest transactions', 'recent transactions', 'transactions from'])) {
    const entries = [
      ...ledger.sales.map((entry) => ({ ...entry, kind: 'sale' })),
      ...ledger.expenses.map((entry) => ({ ...entry, kind: 'expense' })),
      ...ledger.loans.map((entry) => ({ ...entry, item: entry.person, kind: 'credit' })),
      ...ledger.loanPayments.map((entry) => ({ ...entry, item: entry.person, kind: 'loan repayment' })),
      ...ledger.works.map((entry) => ({ ...entry, item: entry.task, amount: entry.wage, kind: 'work' })),
    ].sort((a, b) => b.at.localeCompare(a.at));
    const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const weekday = weekdays.findIndex((day) => has(text, [day]));
    const targetDate = new Date();
    if (weekday >= 0) targetDate.setDate(targetDate.getDate() - ((targetDate.getDay() - weekday + 7) % 7));
    const targetKey = weekday >= 0 ? dateKey(targetDate.toISOString()) : '';
    const filtered = weekday < 0 ? entries : entries.filter((entry) => dateKey(entry.at) === targetKey);
    const shown = filtered.slice(0, 5);
    if (!shown.length) return { text: noData[lang], link: recordsLink };
    return { text: shown.map((entry) => `${entry.kind}: ${entry.item} ₹${money(entry.amount)} (${dateLabel(dateKey(entry.at), lang)})`).join('; '), link: recordsLink };
  }

  if (has(text, ['business summary', 'financial report', 'financial summary', 'business report', 'summary'])) {
    const message: Record<Lang, string> = {
      en: `${PERIOD_LABEL[lang][period]}: sales ₹${money(salesTotal)}, loan repayments ₹${money(repaymentTotal)}, expenses ₹${money(expenseTotal)}, recorded profit ₹${money(recordedProfit)}.`,
      hi: `${PERIOD_LABEL[lang][period]}: बिक्री ₹${money(salesTotal)}, उधार की वापसी ₹${money(repaymentTotal)}, खर्च ₹${money(expenseTotal)}, दर्ज मुनाफ़ा ₹${money(recordedProfit)}।`,
      te: `${PERIOD_LABEL[lang][period]}: అమ్మకాలు ₹${money(salesTotal)}, తిరిగి వచ్చిన అప్పులు ₹${money(repaymentTotal)}, ఖర్చులు ₹${money(expenseTotal)}, నమోదు చేసిన లాభం ₹${money(recordedProfit)}.`,
      ta: `${PERIOD_LABEL[lang][period]}: விற்பனை ₹${money(salesTotal)}, திரும்பப் பெற்ற கடன் ₹${money(repaymentTotal)}, செலவு ₹${money(expenseTotal)}, பதிவு செய்யப்பட்ட லாபம் ₹${money(recordedProfit)}.`,
    };
    return {
      text: message[lang],
      link: profitLink,
    };
  }

  if (has(text, ['compare', 'more than last month', 'profit decreasing'])) {
    const current: Period = period === 'lastMonth' ? 'month' : period === 'lastWeek' || period === 'all' ? 'week' : period;
    const previous: Period = current === 'month' ? 'lastMonth' : current === 'today' ? 'yesterday' : 'lastWeek';
    const metric = has(text, ['expense', 'spend', 'cost']) ? 'expenses' : has(text, ['profit']) ? 'profit' : 'sales';
    const sumFor = (which: Period) => {
      const saleTotal = ledger.sales.filter((entry) => inPeriod(entry.at, which)).reduce((sum, entry) => sum + entry.amount, 0);
      const costTotal = ledger.expenses.filter((entry) => inPeriod(entry.at, which)).reduce((sum, entry) => sum + entry.amount, 0);
      const repayments = (ledger.loanPayments || [])
        .filter((entry) => entry.direction === 'lent' && inPeriod(entry.at, which))
        .reduce((sum, entry) => sum + entry.amount, 0);
      return metric === 'expenses' ? costTotal : metric === 'profit' ? saleTotal + repayments - costTotal : saleTotal;
    };
    const metricLabel: Record<Lang, string> = {
      en: metric,
      hi: metric === 'sales' ? 'बिक्री' : metric === 'profit' ? 'मुनाफ़ा' : 'खर्च',
      te: metric === 'sales' ? 'అమ్మకాలు' : metric === 'profit' ? 'లాభం' : 'ఖర్చులు',
      ta: metric === 'sales' ? 'விற்பனை' : metric === 'profit' ? 'லாபம்' : 'செலவு',
    };
    return { text: `${metricLabel[lang]}: ${PERIOD_LABEL[lang][current]} ₹${money(sumFor(current))}, ${PERIOD_LABEL[lang][previous]} ₹${money(sumFor(previous))}.`, link: profitLink };
  }

  const itemName = namedEntry(text, [
    ...ledger.sales,
    ...ledger.expenses,
    ...ledger.items.map((entry) => ({ item: entry.name })),
  ]) || ['fertilizer', 'fertiliser', 'pesticide', 'seeds', 'seed', 'electricity', 'transport', 'irrigation'].find((name) => has(text, [name])) || null;
  const wantsExpenses = has(text, EXPENSE_TERMS);
  const wantsProfit = has(text, PROFIT_TERMS);
  const wantsSales = has(text, SALES_TERMS);
  if (has(text, ['financial', ...FINANCIAL_TERMS])) {
    const matchesItem = (entry: { item: string }) => !itemName || entry.item.toLowerCase().includes(itemName.toLowerCase());
    const saleRows = sales.filter(matchesItem);
    const expenseRows = expenses.filter(matchesItem);
    let salesAmount = saleRows.reduce((sum, entry) => sum + entry.amount, 0);
    let expensesAmount = expenseRows.reduce((sum, entry) => sum + entry.amount, 0);
    const suppliedAmounts = numericValues(text);
    let suppliedSales = false;
    let suppliedExpenses = false;
    if (wantsSales && wantsExpenses && suppliedAmounts.length > 1) {
      const salesFirst = firstTermIndex(text, SALES_TERMS) <= firstTermIndex(text, EXPENSE_TERMS);
      salesAmount = suppliedAmounts[salesFirst ? 0 : 1];
      expensesAmount = suppliedAmounts[salesFirst ? 1 : 0];
      suppliedSales = true;
      suppliedExpenses = true;
    } else if (suppliedAmounts.length > 0 && wantsSales && !wantsExpenses) {
      salesAmount = suppliedAmounts[0];
      suppliedSales = true;
    } else if (suppliedAmounts.length > 0 && wantsExpenses && !wantsSales) {
      expensesAmount = suppliedAmounts[0];
      suppliedExpenses = true;
    } else if (suppliedAmounts.length === 1 && wantsSales && wantsExpenses) {
      if (firstTermIndex(text, SALES_TERMS) <= firstTermIndex(text, EXPENSE_TERMS)) {
        salesAmount = suppliedAmounts[0];
        suppliedSales = true;
      } else {
        expensesAmount = suppliedAmounts[0];
        suppliedExpenses = true;
      }
    }
    if (has(text, ['how many']) && wantsSales) {
      return { text: `I can report the recorded sales amount${itemName ? ` for ${itemName}` : ''}: ₹${money(salesAmount)}. Units sold are not stored.`, link: recordsLink };
    }
    const hasSalesFactor = suppliedSales || saleRows.length > 0;
    const hasExpensesFactor = suppliedExpenses || expenseRows.length > 0;
    if (wantsProfit && itemName && (!hasSalesFactor || !hasExpensesFactor)) {
      return { text: NOT_TRACKED[lang], link: profitLink };
    }
    if (!wantsProfit && !(wantsExpenses && wantsSales) && !saleRows.length && !expenseRows.length) return { text: noData[lang], link: profitLink };
    const metric = wantsProfit ? 'recorded profit' : wantsExpenses && !wantsSales ? 'expenses' : 'sales';
    const profitRepayments = itemName ? 0 : repaymentTotal;
    const amount = metric === 'expenses' ? expensesAmount : metric === 'recorded profit' ? salesAmount + profitRepayments - expensesAmount : salesAmount;
    if (wantsProfit && has(text, ['am i on profit or loss', 'profit or loss', 'am i making a profit', 'am i in profit', 'am i losing money'])) {
      const status: Record<Lang, string> = {
        en: amount > 0
          ? `You are on a recorded profit of ₹${money(amount)} ${PERIOD_LABEL[lang][period]}.`
          : amount < 0
            ? `You are on a recorded loss of ₹${money(Math.abs(amount))} ${PERIOD_LABEL[lang][period]}.`
            : `Your recorded income and expenses are even ${PERIOD_LABEL[lang][period]}; there is no recorded profit or loss.`,
        hi: amount > 0
          ? `${PERIOD_LABEL[lang][period]} दर्ज मुनाफ़ा ₹${money(amount)} है।`
          : amount < 0
            ? `${PERIOD_LABEL[lang][period]} दर्ज नुकसान ₹${money(Math.abs(amount))} है।`
            : `${PERIOD_LABEL[lang][period]} दर्ज आय और खर्च बराबर हैं; मुनाफ़ा या नुकसान दर्ज नहीं है।`,
        te: amount > 0
          ? `${PERIOD_LABEL[lang][period]} నమోదు చేసిన లాభం ₹${money(amount)}.`
          : amount < 0
            ? `${PERIOD_LABEL[lang][period]} నమోదు చేసిన నష్టం ₹${money(Math.abs(amount))}.`
            : `${PERIOD_LABEL[lang][period]} నమోదు చేసిన ఆదాయం, ఖర్చులు సమానం; లాభం లేదా నష్టం లేదు.`,
        ta: amount > 0
          ? `${PERIOD_LABEL[lang][period]} பதிவு செய்த லாபம் ₹${money(amount)}.`
          : amount < 0
            ? `${PERIOD_LABEL[lang][period]} பதிவு செய்த நட்டம் ₹${money(Math.abs(amount))}.`
            : `${PERIOD_LABEL[lang][period]} பதிவு வருமானமும் செலவும் சமம்; லாபமோ நட்டமோ இல்லை.`,
      };
      return { text: status[lang], link: profitLink };
    }
    const prefix: Record<Lang, Record<string, string>> = {
      en: { expenses: 'Expenses', 'recorded profit': 'Recorded profit', sales: 'Sales' },
      hi: { expenses: 'खर्च', 'recorded profit': 'दर्ज मुनाफ़ा', sales: 'बिक्री' },
      te: { expenses: 'ఖర్చులు', 'recorded profit': 'నమోదు చేసిన లాభం', sales: 'అమ్మకాలు' },
      ta: { expenses: 'செலவு', 'recorded profit': 'பதிவு செய்யப்பட்ட லாபம்', sales: 'விற்பனை' },
    };
    const qualifier = itemName ? ` ${itemName}` : '';
    return { text: `${prefix[lang][metric]}${qualifier} ${PERIOD_LABEL[lang][period]}: ₹${money(amount)}.`, link: profitLink };
  }

  return null;
}

function requestedLanguage(text: string): Lang | null {
  if (has(text, ['telugu', 'తెలుగు'])) return 'te';
  if (has(text, ['tamil', 'தமிழ்'])) return 'ta';
  if (has(text, ['hindi', 'हिंदी'])) return 'hi';
  if (has(text, ['english'])) return 'en';
  return null;
}

export function answerQuestion(text: string, lang: Lang, role: Role, stats?: Insight, ledger?: Ledger): Answer {
  const q = `${LANG_QUERY[lang]} farming lesson`;
  const targetLanguage = requestedLanguage(text);
  if (targetLanguage && has(text, ['speak in', 'change my language', 'show this information in', 'explain this video in', 'in telugu', 'in hindi', 'in tamil', 'in english'])) {
    const languageName: Record<Lang, Record<Lang, string>> = {
      en: { en: 'English', hi: 'Hindi', te: 'Telugu', ta: 'Tamil' },
      hi: { en: 'अंग्रेज़ी', hi: 'हिंदी', te: 'तेलुगु', ta: 'तमिल' },
      te: { en: 'ఇంగ్లీష్', hi: 'హిందీ', te: 'తెలుగు', ta: 'తమిళం' },
      ta: { en: 'ஆங்கிலம்', hi: 'இந்தி', te: 'தெலுங்கு', ta: 'தமிழ்' },
    };
    const videoRequest = has(text, VIDEO_INTENT);
    const messages: Record<Lang, string> = {
      en: `Changing the app language to ${languageName[lang][targetLanguage]}.`,
      hi: `ऐप की भाषा ${languageName[lang][targetLanguage]} की जा रही है।`,
      te: `యాప్ భాషను ${languageName[lang][targetLanguage]}లోకి మారుస్తున్నాను.`,
      ta: `பயன்பாட்டு மொழியை ${languageName[lang][targetLanguage]}க்கு மாற்றுகிறேன்.`,
    };
    return {
      text: messages[lang],
      link: { label: OPEN_LANGUAGE[lang], tab: videoRequest ? 'learn' : 'home', focus: videoRequest ? undefined : 'language', lang: targetLanguage },
      videoQuery: videoRequest ? text : undefined,
    };
  }
  if (has(text, LANGUAGE_INTENT)) {
    return { text: ROUTE_MESSAGE[lang].language, link: { label: OPEN_LANGUAGE[lang], tab: 'home', focus: 'language' } };
  }
  if (has(text, MESSAGE_INTENT)) {
    return { text: ROUTE_MESSAGE[lang].message, link: { label: OPEN_CHAT[lang], tab: 'help' } };
  }
  if (has(text, VIDEO_INTENT)) {
    return { text: ROUTE_MESSAGE[lang].videos, videoQuery: text, link: { label: OPEN_LESSONS[lang], tab: 'learn' } };
  }
  if (has(text, UPDATE_INTENT) && has(text, RECORD_INTENT)) {
    return { text: ROUTE_MESSAGE[lang].updateRecord, link: { label: OPEN_RECORDS[lang], tab: 'records' } };
  }
  if (has(text, CREATE_INTENT) && has(text, ITEM_INTENT)) {
    return { text: ROUTE_MESSAGE[lang].addItem, link: { label: OPEN_ITEMS[lang], tab: 'records' } };
  }
  if (has(text, CREATE_INTENT) && has(text, RECORD_INTENT)) {
    return { text: ROUTE_MESSAGE[lang].addRecord, link: { label: OPEN_HOME[lang], tab: 'home' } };
  }
  if (ledger) {
    const savedDataAnswer = answerFromLedger(text, lang, ledger);
    if (savedDataAnswer) return savedDataAnswer;
  }
  if (has(text, RECORD_TERMS)) {
    return {
      text: lang === 'en'
        ? 'Here are your saved sales, expenses, credit, and work entries.'
        : lang === 'hi'
          ? 'यहाँ आपकी दर्ज बिक्री, खर्च, उधार और काम की प्रविष्टियाँ हैं।'
          : lang === 'te'
            ? 'మీరు నమోదు చేసిన అమ్మకాలు, ఖర్చులు, అప్పులు, పనుల వివరాలు ఇక్కడ ఉన్నాయి.'
            : 'உங்கள் விற்பனை, செலவு, கடன், வேலைப் பதிவுகள் இங்கே உள்ளன.',
      link: { label: OPEN_RECORDS[lang], tab: 'records' },
    };
  }
  if (has(text, FINANCIAL_TERMS) && has(text, REPORT_INTENT)) {
    return stats
      ? profitReport(stats, lang)
      : { text: PROFIT_EXPLANATION[lang], link: { label: OPEN_PROFIT[lang], tab: 'home' } };
  }
  if (has(text, ['profit', 'profits', 'loss', 'losses', 'मुनाफा', 'लाभ', 'नुकसान', 'లాభం', 'நட்டம்', 'லாபம்'])) {
    return { text: PROFIT_EXPLANATION[lang], link: { label: OPEN_PROFIT[lang], tab: 'home' } };
  }
  if (has(text, ['wilt', 'wilted', 'wilting', 'curl', 'curling', 'rolling', 'मुरझ', 'వాడ', 'வாடு', 'சுருங்', 'पत्ति'])) {
    return { text: LINES.wilt[lang], videoQuery: `leaf wilt rolling crop ${q}`, link: { label: OPEN_LESSONS[lang], tab: 'learn' } };
  }
  if (has(text, ['yellow', 'holes in crop leaves', 'pest', 'pests', 'insect', 'insects', 'water my tomato', 'water tomato', 'tomato plants', 'fungal infection', 'fungal disease', 'crop disease', 'nutrient deficiency', 'nutrient deficiencies', 'soil fertility', 'soil quality', 'drip irrigation', 'prepare my land', 'growing slowly', 'plants growing slowly'])) {
    const topic = has(text, ['pest', 'pests', 'insect', 'insects', 'holes in crop leaves']) ? 'pest'
      : has(text, ['water tomato', 'water my tomato', 'drip irrigation']) ? 'water'
        : has(text, ['soil fertility', 'soil quality', 'prepare my land']) ? 'soil'
          : has(text, ['fungal', 'crop disease']) ? 'disease'
            : has(text, ['yellow', 'nutrient deficiency', 'nutrient deficiencies', 'growing slowly', 'plants growing slowly']) ? 'symptom'
              : 'general';
    const care: Record<Lang, Record<'pest' | 'water' | 'soil' | 'disease' | 'symptom' | 'general', string>> = {
      en: {
        pest: 'Inspect both sides of leaves and identify the insect before treating. Remove badly affected leaves when practical; avoid spraying an unknown pesticide and ask a local agricultural expert if it spreads.',
        water: 'Water near the roots and keep the soil evenly moist, not waterlogged. The right frequency depends on soil, weather, and crop stage; check the soil before watering.',
        soil: 'A soil test is the best starting point. Compost, good drainage, and crop rotation can help; avoid adding fertilizer without knowing what the soil needs.',
        disease: 'Remove infected plant debris when practical, improve airflow, and avoid wetting foliage late in the day. Confirm the disease before applying any treatment.',
        symptom: 'Yellowing or slow growth can have several causes, including water, nutrients, pests, or disease. Check soil moisture and the whole plant; confirm treatment with a local agricultural expert.',
        general: 'Tell me the crop and the symptoms for more useful guidance. Avoid applying pesticides or fertilizer until the problem is identified.',
      },
      hi: {
        pest: 'पत्तियों के दोनों ओर देखकर कीट पहचानें। बहुत प्रभावित पत्तियाँ हटाएँ; अज्ञात कीटनाशक न छिड़कें और समस्या फैलने पर स्थानीय कृषि विशेषज्ञ से पूछें।',
        water: 'जड़ों के पास पानी दें और मिट्टी नम रखें, जलभराव न होने दें। पानी की मात्रा मिट्टी, मौसम और फसल की अवस्था पर निर्भर करती है; पहले मिट्टी जाँचें।',
        soil: 'मिट्टी की जाँच से शुरुआत करें। कंपोस्ट, अच्छी जल निकासी और फसल चक्र मदद कर सकते हैं; बिना जाँच खाद न डालें।',
        disease: 'संक्रमित अवशेष हटाएँ, हवा का आवागमन रखें और देर शाम पत्तियों को गीला करने से बचें। उपचार से पहले बीमारी की पुष्टि करें।',
        symptom: 'पीली पत्तियों या धीमी बढ़त के कई कारण हो सकते हैं—पानी, पोषक तत्व, कीट या बीमारी। मिट्टी और पूरे पौधे की जाँच कर स्थानीय कृषि विशेषज्ञ से सलाह लें।',
        general: 'बेहतर सलाह के लिए फसल और लक्षण बताइए। समस्या पहचाने बिना कीटनाशक या खाद न डालें।',
      },
      te: {
        pest: 'ఆకుల రెండు వైపులా చూసి పురుగును గుర్తించండి. బాగా దెబ్బతిన్న ఆకులను తొలగించండి; తెలియని పురుగుమందు పిచికారీ చేయకండి, సమస్య పెరిగితే స్థానిక వ్యవసాయ నిపుణుడిని అడగండి.',
        water: 'వేర్ల దగ్గర నీరు పెట్టి మట్టిని తేమగా ఉంచండి, నీరు నిల్వ ఉండనివ్వకండి. నీటి అవసరం మట్టి, వాతావరణం, పంట దశపై ఆధారపడి ఉంటుంది; ముందుగా మట్టిని చూడండి.',
        soil: 'మట్టి పరీక్షతో ప్రారంభించండి. కంపోస్ట్, మంచి నీటి పారుదల, పంట మార్పు సహాయపడతాయి; అవసరం తెలియకుండా ఎరువు వేయకండి.',
        disease: 'సాధ్యమైనంతవరకు వ్యాధిగ్రస్త అవశేషాలను తొలగించి, గాలి ప్రసరణ ఉండేలా చూడండి; చికిత్సకు ముందు వ్యాధిని నిర్ధారించండి.',
        symptom: 'ఆకులు పసుపు కావడం లేదా పెరుగుదల మందగించడం నీరు, పోషకాలు, పురుగులు లేదా వ్యాధి వల్ల కావచ్చు. మట్టిని, మొత్తం మొక్కను పరిశీలించి స్థానిక వ్యవసాయ నిపుణుడిని సంప్రదించండి.',
        general: 'మరింత ఉపయోగకరమైన సూచనకు పంట పేరు, లక్షణాలు చెప్పండి. సమస్య గుర్తించే వరకు పురుగుమందు లేదా ఎరువు వేయకండి.',
      },
      ta: {
        pest: 'இலைகளின் இருபுறமும் பார்த்து பூச்சியை அடையாளம் காணுங்கள். அதிகம் பாதித்த இலைகளை அகற்றுங்கள்; தெரியாத பூச்சிக்கொல்லியைத் தெளிக்க வேண்டாம், பரவினால் உள்ளூர் வேளாண் நிபுணரிடம் கேளுங்கள்.',
        water: 'வேருக்கு அருகில் நீர் ஊற்றி மண்ணை ஈரமாக வைத்திருங்கள்; நீர் தேங்க விட வேண்டாம். மண், வானிலை, பயிர் நிலையைப் பொறுத்து நீரின் அளவு மாறும்; முதலில் மண்ணைச் சரிபாருங்கள்.',
        soil: 'மண் பரிசோதனையுடன் தொடங்குங்கள். மட்கு, நல்ல வடிகால், பயிர் சுழற்சி உதவும்; தேவையை அறியாமல் உரமிட வேண்டாம்.',
        disease: 'முடிந்தால் பாதித்த கழிவுகளை அகற்றி காற்றோட்டத்தை மேம்படுத்துங்கள். சிகிச்சைக்கு முன் நோயை உறுதிப்படுத்துங்கள்.',
        symptom: 'மஞ்சள் இலைகள் அல்லது மெதுவான வளர்ச்சிக்கு நீர், ஊட்டச்சத்து, பூச்சி அல்லது நோய் காரணமாக இருக்கலாம். மண்ணையும் முழுச் செடியையும் பார்த்து உள்ளூர் வேளாண் நிபுணரிடம் உறுதிப்படுத்துங்கள்.',
        general: 'பயனுள்ள வழிகாட்டுதலுக்கு பயிர் மற்றும் அறிகுறிகளைச் சொல்லுங்கள். பிரச்சினை கண்டறியப்படும் வரை பூச்சிக்கொல்லி அல்லது உரம் இட வேண்டாம்.',
      },
    };
    return { text: care[lang][topic], videoQuery: `${text} ${q}`, link: { label: OPEN_LESSONS[lang], tab: 'learn' } };
  }
  if (has(text, ['rotation', 'next crop', 'फसल बदल', 'फसल चक्र', 'పంట మార్పు', 'பயிரை மாற', 'change the crop', 'పంట ఎప్పుడు'])) {
    return { text: LINES.rotate[lang], videoQuery: `crop rotation pulse ${q}`, link: { label: OPEN_LESSONS[lang], tab: 'learn' } };
  }
  if (has(text, ['fertilizer', 'fertiliser', 'खाद', 'ఎరువు', 'உரம்', 'compost'])) {
    return { text: LINES.feed[lang], videoQuery: `balanced fertilizer compost ${q}`, link: { label: OPEN_LESSONS[lang], tab: 'learn' } };
  }
  if (has(text, ['store harvested tomatoes', 'store tomatoes', 'store tomato'])) {
    const storage: Record<Lang, string> = {
      en: 'Keep harvested tomatoes in a cool, shaded, ventilated place and separate bruised fruit. Avoid sealing damp tomatoes in a bag.',
      hi: 'टमाटर को ठंडी, छायादार और हवादार जगह रखें। चोट लगे फलों को अलग करें और गीले टमाटरों को बंद थैले में न रखें।',
      te: 'కోత చేసిన టమాటాలను చల్లని, నీడ ఉన్న గాలి వచ్చే చోట ఉంచండి. దెబ్బతిన్న పండ్లను వేరు చేయండి; తడి టమాటాలను మూసిన సంచిలో పెట్టకండి.',
      ta: 'அறுவடை செய்த தக்காளிகளை குளிர்ச்சியான, நிழலான, காற்றோட்டமான இடத்தில் வையுங்கள். சேதமான பழங்களைப் பிரிக்கவும்; ஈரமான தக்காளிகளை மூடிய பையில் வைக்க வேண்டாம்.',
    };
    return { text: storage[lang], videoQuery: `tomato post harvest storage ${q}`, link: { label: OPEN_LESSONS[lang], tab: 'learn' } };
  }
  if (has(text, ['storage', 'store', 'भंडार', 'నిల్వ', 'சேமி', 'grain', 'अनाज', 'ధాన్యం', 'தானிய'])) {
    return { text: LINES.store[lang], videoQuery: `grain storage drying ${q}`, link: { label: OPEN_LESSONS[lang], tab: 'learn' } };
  }
  if (has(text, ['noise', 'noisy', 'wrong', 'trust', 'शोर', 'गलत', 'శబ్దం', 'తప్పు', 'இரைச்சல்', 'தவறு'])) {
    return { text: LINES.noise[lang], link: { label: OPEN_LESSONS[lang], tab: 'learn' } };
  }
  if (has(text, ['wage', 'wages', 'मज़दूरी', 'मजदूरी', 'కూలీ', 'கூலி', 'paid', 'बाकी', 'బాకీ', 'பாக்கி'])) {
    return { text: LINES.wage[lang], link: { label: OPEN_RECORDS[lang], tab: 'records' } };
  }
  if (has(text, ['credit', 'udhaar', 'उधार', 'అప్పు', 'கடன்', 'loan'])) {
    return { text: LINES.credit[lang], link: { label: OPEN_RECORDS[lang], tab: 'records' } };
  }
  if (has(text, ['how do i use voice', 'how do i add', 'how do i record', 'how do i log', 'how to record', 'how do i use the app', 'what can i do', 'कैसे जोड़', 'कैसे दर्ज', 'ఎలా నమోదు', 'எப்படி பதிவு'])) {
    return { text: LINES.howto[lang], link: { label: OPEN_RECORDS[lang], tab: 'home' } };
  }
  if (has(text, ['crop', 'crops', 'tomato', 'paddy', 'plant', 'soil', 'seed', 'fertilizer', 'fertiliser', 'pesticide', 'irrigation', 'insect', 'pest', 'fungal', 'water', 'harvest', 'grain', 'farming', 'farm'])) {
    const guidance: Record<Lang, string> = {
      en: 'I can open a farming lesson for this topic. For advice about a crop problem, include the crop, symptoms, and when they started; verify treatment with a local agricultural expert.',
      hi: 'इस विषय पर खेती का पाठ खोल सकता हूँ। फसल की समस्या हो तो फसल, लक्षण और शुरुआत का समय बताइए; उपचार स्थानीय कृषि विशेषज्ञ से जाँचें।',
      te: 'ఈ అంశంపై వ్యవసాయ పాఠాన్ని తెరవగలను. పంట సమస్యైతే పంట పేరు, లక్షణాలు, ఎప్పుడు మొదలయ్యాయో చెప్పండి; చికిత్సను స్థానిక వ్యవసాయ నిపుణుడితో నిర్ధారించండి.',
      ta: 'இந்தத் தலைப்பில் வேளாண் பாடத்தைத் திறக்கலாம். பயிர் பிரச்சினைக்கு பயிர், அறிகுறிகள், தொடங்கிய நேரத்தைச் சொல்லுங்கள்; சிகிச்சையை உள்ளூர் வேளாண் நிபுணரிடம் உறுதிப்படுத்துங்கள்.',
    };
    return { text: guidance[lang], videoQuery: `${text} ${q}`, link: { label: OPEN_LESSONS[lang], tab: 'learn' } };
  }
  if (has(text, ['hello', 'hi', 'namaste', 'namaskar', 'नमस्ते', 'నమస్కారం', 'வணக்கம்'])) {
    return { text: LINES.greet[lang] };
  }
  return { text: FALLBACK[role][lang] };
}
