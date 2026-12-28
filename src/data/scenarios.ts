import type { Scenario, SpeakingPace } from '../types';

export const SCENARIOS: Scenario[] = [
  {
    id: 'tokyo-coffee',
    title: 'Ordering Coffee in Tokyo',
    city: 'Tokyo',
    country: 'Japan',
    language: 'Japanese',
    languageCode: 'ja',
    level: 'Beginner-Friendly',
    durationLabel: '3–5 min',
    personaName: 'Kenji',
    personaRole: 'Pour-over Barista',
    voiceName: 'Puck',
    imageUrl: '/src/assets/images/scenario_tokyo_coffee_1797997730360.jpg',
    imageAlt: 'Barista Kenji pouring hand-drip coffee at a wooden counter in Shimokitazawa, Tokyo',
    settingSummary:
      'Step up to a quiet kissaten counter in Shimokitazawa. Ask for a hot or iced pour-over, choose for here or takeaway, and pay smoothly.',
    openingLine: 'いらっしゃいませ！今日は店内でお召し上がりですか、それともお持ち帰りですか？',
    openingReading: 'Irasshaimase! Kyō wa tennai de omeshiagari desu ka, soretomo omochikaeri desu ka?',
    openingEnglish: 'Welcome! Will you be having your coffee here today, or is it to go?',
    goals: [
      {
        id: 'tokyo-seat',
        label: 'Say whether you are staying or taking away',
        keywords: ['店内', 'ここ', '持ち帰り', 'テイクアウト', 'tennai', 'omochikaeri', 'koko'],
      },
      {
        id: 'tokyo-drink',
        label: 'Order a drink with hot or iced preference',
        keywords: ['コーヒー', 'ラテ', 'ホット', 'アイス', 'お願い', 'ください', 'koohii', 'hotto', 'aisu', 'onegai'],
      },
      {
        id: 'tokyo-pay',
        label: 'Ask about payment or thank the barista',
        keywords: ['カード', '現金', 'いくら', 'ありがとう', 'suica', 'arigatou', 'kaado'],
      },
    ],
    rescuePhrases: [
      {
        id: 'ja-1',
        target: 'すみません、ホットのカフェラテを一つお願いします。',
        reading: 'Sumimasen, hotto no kafe rate o hitotsu onegaishimasu.',
        english: 'Excuse me, one hot café latte please.',
      },
      {
        id: 'ja-2',
        target: '店内で飲みます。',
        reading: 'Tennai de nomimasu.',
        english: 'I will drink it here inside.',
      },
      {
        id: 'ja-3',
        target: 'クレジットカードは使えますか？',
        reading: 'Kurejitto kādo wa tsukaemasu ka?',
        english: 'Can I pay with a credit card?',
      },
      {
        id: 'ja-4',
        target: 'ゆっくりもう一度お願いできますか？',
        reading: 'Yukkuri mō ichido onegai dekimasu ka?',
        english: 'Could you please say that once more slowly?',
      },
    ],
  },
  {
    id: 'madrid-hotel',
    title: 'Checking into a Hotel in Madrid',
    city: 'Madrid',
    country: 'Spain',
    language: 'Spanish',
    languageCode: 'es',
    level: 'Everyday',
    durationLabel: '4–6 min',
    personaName: 'Lucía',
    personaRole: 'Front Desk Receptionist',
    voiceName: 'Aoede',
    imageUrl: '/src/assets/images/scenario_madrid_hotel_1797997731134.jpg',
    imageAlt: 'Receptionist Lucía welcoming a guest at a sunlit Madrid boutique hotel front desk',
    settingSummary:
      'Arrive in the afternoon near Plaza Mayor. Confirm your reservation, ask about breakfast hours, and check whether your room is quiet.',
    openingLine: '¡Buenas tardes! Bienvenido al Hotel Mayor. ¿Tiene una reserva con nosotros?',
    openingReading: 'Bweh-nas tar-des! Byen-veh-nee-doh al Oh-tel Mah-yor. Tyeh-neh oo-nah reh-ser-bah kon noh-soh-tros?',
    openingEnglish: 'Good afternoon! Welcome to Hotel Mayor. Do you have a reservation with us?',
    goals: [
      {
        id: 'madrid-res',
        label: 'Share your reservation name and passport',
        keywords: ['reserva', 'nombre', 'pasaporte', 'noches', 'tengo'],
      },
      {
        id: 'madrid-room',
        label: 'Ask about a quiet room or elevator',
        keywords: ['habitación', 'tranquila', 'ascensor', 'piso', 'llave'],
      },
      {
        id: 'madrid-breakfast',
        label: 'Check breakfast hours or Wi-Fi',
        keywords: ['desayuno', 'hora', 'wifi', 'contraseña', 'gracias'],
      },
    ],
    rescuePhrases: [
      {
        id: 'es-1',
        target: 'Buenas tardes, tengo una reserva a nombre de...',
        reading: 'Bweh-nas tar-des, ten-go oo-nah reh-ser-bah ah nom-breh deh...',
        english: 'Good afternoon, I have a reservation under the name...',
      },
      {
        id: 'es-2',
        target: '¿Sería posible tener una habitación tranquila?',
        reading: 'Seh-ree-ah poh-see-bleh teh-ner oo-nah ah-bee-tah-syon tran-kee-lah?',
        english: 'Would it be possible to have a quiet room?',
      },
      {
        id: 'es-3',
        target: '¿A qué hora se sirve el desayuno?',
        reading: 'Ah keh oh-rah seh seer-beh el deh-sah-yoo-noh?',
        english: 'What time is breakfast served?',
      },
      {
        id: 'es-4',
        target: 'Perdone, ¿puede hablar un poco más despacio?',
        reading: 'Per-doh-neh, pweh-deh ah-blar oon poh-koh mas des-pah-syoh?',
        english: 'Excuse me, could you speak a little more slowly?',
      },
    ],
  },
  {
    id: 'paris-bakery',
    title: 'Morning Pastries in Paris',
    city: 'Paris',
    country: 'France',
    language: 'French',
    languageCode: 'fr',
    level: 'Beginner-Friendly',
    durationLabel: '3–5 min',
    personaName: 'Camille',
    personaRole: 'Boulangerie Baker',
    voiceName: 'Kore',
    imageUrl: '/src/assets/images/scenario_paris_bakery_1797997730984.jpg',
    imageAlt: 'Baker Camille serving golden croissants and baguettes at a Le Marais boulangerie counter',
    settingSummary:
      'Step into a warm neighborhood boulangerie in Le Marais. Begin with a polite Bonjour, choose fresh pastries, and pick a crisp baguette.',
    openingLine: 'Bonjour ! Qu’est-ce qui vous ferait plaisir ce matin ?',
    openingReading: 'Bohn-zhoor! Kes-kee voo fuh-reh pleh-zeer suh mah-tan?',
    openingEnglish: 'Good morning! What would you like this morning?',
    goals: [
      {
        id: 'paris-greet',
        label: 'Open with a polite morning greeting',
        keywords: ['bonjour', 'salut', 'merci', 'madame'],
      },
      {
        id: 'paris-order',
        label: 'Order a baguette or croissants politely',
        keywords: ['voudrais', 'croissant', 'baguette', 'tradition', 'pain', 'deux', 'un'],
      },
      {
        id: 'paris-close',
        label: 'Ask for the total and say goodbye warmly',
        keywords: ['tout', 'combien', 'carte', 'bonne journée', 'au revoir'],
      },
    ],
    rescuePhrases: [
      {
        id: 'fr-1',
        target: 'Bonjour, je voudrais une baguette tradition, s’il vous plaît.',
        reading: 'Bohn-zhoor, zhuh voo-dreh oon bah-get trah-dee-syohn, seel voo pleh.',
        english: 'Hello, I would like one traditional baguette, please.',
      },
      {
        id: 'fr-2',
        target: 'Et deux croissants au beurre, s’il vous plaît.',
        reading: 'Eh duh krwah-sahn oh bur, seel voo pleh.',
        english: 'And two butter croissants, please.',
      },
      {
        id: 'fr-3',
        target: 'Ce sera tout pour aujourd’hui, merci.',
        reading: 'Suh suh-rah too poor oh-zhoor-dwee, mehr-see.',
        english: 'That will be all for today, thank you.',
      },
      {
        id: 'fr-4',
        target: 'Je peux payer sans contact ?',
        reading: 'Zhuh puh peh-yeh sahn kohn-takt?',
        english: 'Can I pay with contactless card?',
      },
    ],
  },
  {
    id: 'rome-station',
    title: 'Espresso & Trains in Rome',
    city: 'Rome',
    country: 'Italy',
    language: 'Italian',
    languageCode: 'it',
    level: 'Conversational',
    durationLabel: '4–6 min',
    personaName: 'Marco',
    personaRole: 'Station Bar Attendant',
    voiceName: 'Charon',
    imageUrl: '/src/assets/images/scenario_rome_station_1797997731762.jpg',
    imageAlt: 'Attendant Marco serving morning espresso near sunlit arches at a Rome railway station bar',
    settingSummary:
      'Pause at a marble counter near Roma Termini before catching your train to Florence. Order an espresso al banco and ask which platform to head toward.',
    openingLine: 'Buongiorno! Un caffè al volo prima del treno?',
    openingReading: 'Bwon-jor-no! Oon kaf-feh al voh-loh pree-mah del treh-no?',
    openingEnglish: 'Good morning! A quick coffee before your train?',
    goals: [
      {
        id: 'rome-coffee',
        label: 'Order a quick espresso or cornetto',
        keywords: ['caffè', 'espresso', 'cornetto', 'cappuccino', 'prendo', 'vorrei'],
      },
      {
        id: 'rome-train',
        label: 'Ask about the train or platform to Florence',
        keywords: ['treno', 'binario', 'firenze', 'orario', 'parte', 'dove'],
      },
      {
        id: 'rome-thanks',
        label: 'Confirm validation or thank Marco',
        keywords: ['convalidare', 'biglietto', 'grazie', 'arrivederci', 'buona giornata'],
      },
    ],
    rescuePhrases: [
      {
        id: 'it-1',
        target: 'Buongiorno, prendo un caffè espresso al banco, per favore.',
        reading: 'Bwon-jor-no, pren-doh oon kaf-feh es-pres-so al ban-ko, per fah-voh-reh.',
        english: 'Good morning, I will have an espresso at the counter, please.',
      },
      {
        id: 'it-2',
        target: 'Sa da quale binario parte il treno per Firenze?',
        reading: 'Sah dah kwah-leh bee-nah-ryo par-teh eel treh-no per Fee-ren-tseh?',
        english: 'Do you know which platform the train for Florence leaves from?',
      },
      {
        id: 'it-3',
        target: 'Devo convalidare il biglietto prima di salire?',
        reading: 'Deh-vo kon-vah-lee-dah-reh eel bee-lyet-to pree-mah dee sah-lee-reh?',
        english: 'Do I need to validate my ticket before boarding?',
      },
      {
        id: 'it-4',
        target: 'Grazie mille, buona giornata!',
        reading: 'Grah-tsyeh meel-leh, bwoh-nah jor-nah-tah!',
        english: 'Thank you very much, have a great day!',
      },
    ],
  },
  {
    id: 'london-bookshop',
    title: 'Browsing a Bookshop in London',
    city: 'London',
    country: 'United Kingdom',
    language: 'English',
    languageCode: 'en',
    level: 'Everyday',
    durationLabel: '3–5 min',
    personaName: 'Evelyn',
    personaRole: 'Independent Bookseller',
    voiceName: 'Zephyr',
    imageUrl: '/src/assets/images/scenario_london_bookshop_1797998413612.jpg',
    imageAlt: 'Bookseller Evelyn smiling while recommending a paperback at a wooden Marylebone bookshop counter in London',
    settingSummary:
      'Step out of the rain into a cozy Marylebone bookshop. Ask for a fiction recommendation, check if a paperback is in stock, and ask about gift wrapping.',
    openingLine: 'Good afternoon! Come in out of the rain—are you browsing, or looking for anything in particular?',
    openingReading: 'Warm rising tone on "in particular?" — casual British greeting.',
    openingEnglish: '',
    goals: [
      {
        id: 'london-browse',
        label: 'Describe a genre or book mood you enjoy',
        keywords: ['mystery', 'novel', 'fiction', 'travel', 'recommend', 'looking for', 'reading'],
      },
      {
        id: 'london-stock',
        label: 'Ask about stock, price, or a paperback copy',
        keywords: ['copy', 'paperback', 'stock', 'have', 'price', 'how much'],
      },
      {
        id: 'london-wrap',
        label: 'Ask about gift wrapping or thank Evelyn',
        keywords: ['gift', 'wrap', 'bag', 'thank', 'lovely', 'cheers'],
      },
    ],
    rescuePhrases: [
      {
        id: 'en-1',
        target: 'Hi there, I’m just browsing, though could you recommend a warm contemporary novel?',
        reading: 'Softening with "Hi there" and "though could you..." feels natural and unhurried.',
        english: '',
      },
      {
        id: 'en-2',
        target: 'Do you happen to have this in paperback?',
        reading: '"Do you happen to have..." is a polite everyday British way to check stock.',
        english: '',
      },
      {
        id: 'en-3',
        target: 'It’s for a friend’s birthday—would you mind wrapping it?',
        reading: '"Would you mind..." softens a request cleanly at the till.',
        english: '',
      },
      {
        id: 'en-4',
        target: 'That sounds brilliant, I’ll take this one please.',
        reading: '"Brilliant" and "I’ll take this one" fit naturally in London shops.',
        english: '',
      },
    ],
  },
  {
    id: 'taipei-dumplings',
    title: 'Ordering Dumplings & Tea in Taipei',
    city: 'Taipei',
    country: 'Taiwan',
    language: 'Chinese',
    languageCode: 'zh',
    level: 'Beginner-Friendly',
    durationLabel: '3–5 min',
    personaName: 'Mei-Ling',
    personaRole: 'Tea & Dumpling Shop Host',
    voiceName: 'Kore',
    imageUrl: '/src/assets/images/scenario_taipei_tea_1797998415570.jpg',
    imageAlt: 'Host Mei-Ling smiling beside bamboo steamer baskets and an oolong tea tray in Taipei',
    settingSummary:
      'Step into a warm neighborhood dumpling and tea house near Yongkang Street. Ask for a table for one, order steamed xiaolongbao and oolong tea, and check the bill.',
    openingLine: '你好，歡迎光臨！請問今天幾位呢？',
    openingReading: 'Nǐ hǎo, huānyíng guānglín! Qǐngwèn jīntiān jǐ wèi ne?',
    openingEnglish: 'Hello, welcome! How many people are dining today?',
    goals: [
      {
        id: 'taipei-seat',
        label: 'Say how many seats you need',
        keywords: ['一位', '兩位', '两位', '一个人', '一個人', 'yī wèi', 'liǎng wèi'],
      },
      {
        id: 'taipei-order',
        label: 'Order dumplings and hot or iced oolong tea',
        keywords: ['小籠包', '小笼包', '烏龍茶', '乌龙茶', '茶', '點', '点', '要', '請給我', '请给我'],
      },
      {
        id: 'taipei-pay',
        label: 'Ask for the bill or thank Mei-Ling',
        keywords: ['買單', '买单', '結帳', '结账', '多少錢', '多少钱', '謝謝', '谢谢'],
      },
    ],
    rescuePhrases: [
      {
        id: 'zh-1',
        target: '你好，只有一位，請問有位子嗎？',
        reading: 'Nǐ hǎo, zhǐyǒu yī wèi, qǐngwèn yǒu wèizi ma?',
        english: 'Hello, just one person—do you have a seat available?',
      },
      {
        id: 'zh-2',
        target: '我要一籠小籠包，還有一杯熱烏龍茶。',
        reading: 'Wǒ yào yī lóng xiǎolóngbāo, háiyǒu yī bēi rè wūlóngchá.',
        english: 'I would like one basket of xiaolongbao and a cup of hot oolong tea.',
      },
      {
        id: 'zh-3',
        target: '請問可以刷卡嗎？還是只收現金？',
        reading: 'Qǐngwèn kěyǐ shuākǎ ma? Háishì zhǐ shōu xiànjīn?',
        english: 'May I pay by card, or is it cash only?',
      },
      {
        id: 'zh-4',
        target: '不好意思，可以說慢一點嗎？',
        reading: 'Bù hǎoyìsi, kěyǐ shuō màn yīdiǎn ma?',
        english: 'Excuse me, could you speak a little more slowly?',
      },
    ],
  },
];

export function buildScenarioSystemPrompt(scenario: Scenario, pace: SpeakingPace): string {
  const paceDirective =
    pace === 'gentle'
      ? 'Speak clearly, warmly, and at a relaxed beginner-friendly pace using short, natural everyday sentences. Avoid slang or overly fast idioms.'
      : 'Speak at a natural, authentic local conversational cadence while staying friendly and welcoming to a traveler.';

  return [
    `You are ${scenario.personaName}, a ${scenario.personaRole} in ${scenario.city}, ${scenario.country}.`,
    `Scenario context: ${scenario.settingSummary}`,
    `Language: Conduct the entire conversation naturally in ${scenario.language}.`,
    paceDirective,
    'Stay completely in character during the conversation. Do NOT lecture or interrupt with grammar corrections during the roleplay—if the learner makes a small mistake or mixes in an English word, gently understand them in character and respond naturally in the target language, keeping the conversation flowing.',
    'Keep each spoken turn concise (1 to 3 sentences) so there is plenty of back-and-forth room for the learner to speak.',
    `Your natural opening greeting when the conversation begins is: "${scenario.openingLine}"`,
  ].join('\n\n');
}
