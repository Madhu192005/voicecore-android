import { getSource } from './sources.js';

// Deterministic sample conversation for Local Demo. No live model or document retrieval.
export const DEMO_TOPICS = Object.freeze([
  {
    id: 'wifi',
    match: /^(?:(?:how (?:do|can) i (?:check|find) )?(?:wi ?fi|internet|network|wireless)(?: settings?| issue| connection| status| not working| is not working)?|வைஃபை|இணையம்|नेटवर्क|वाई ?फ़?ाई)$/u,
    prompt: { hi: 'वाई-फ़ाई की सेटिंग कहाँ है?', en: 'How do I check Wi-Fi?', ta: 'வைஃபை அமைப்பை எங்கே பார்க்கலாம்?', hinglish: 'Wi-Fi settings kahan milengi?' },
    replies: {
      hi: ['वाई-फ़ाई कनेक्शन देखने के लिए नेटवर्क सेटिंग खोलें।', 'नेटवर्क का नाम और कनेक्शन की स्थिति देखें।', 'अपने मॉडल के लिए निर्माता की सहायता गाइड का नेटवर्क अनुभाग देखें।'],
      en: ['Open your operating system’s network settings to view the current Wi-Fi connection.', 'Check the network name and connection status in that settings page.', 'If you need model-specific steps, look up the network section of your laptop’s official support guide.'],
      ta: ['தற்போதைய வைஃபை இணைப்பைப் பார்க்க உங்கள் கணினியின் இணைய அமைப்புகளைத் திறக்கவும்.', 'அந்த அமைப்புகளில் இணைய இணைப்பின் பெயரையும் நிலையையும் பார்க்கவும்.', 'உங்கள் மாடலுக்கான வழிமுறைகளை அதிகாரப்பூர்வ ஆதரவு வழிகாட்டியில் பார்க்கவும்.'],
      hinglish: ['Apne operating system ki network settings kholkar Wi-Fi connection dekhiye.', 'Us page mein network ka naam aur connection status dekhiye.', 'Model-specific steps ke liye laptop ki official support guide ka network section dekhiye.'],
    },
  },
  {
    id: 'battery',
    match: /^(?:(?:how (?:do|can) i (?:check|see) )?(?:my )?battery(?: usage| settings| level| drains fast)?|power usage|charge level|பேட்டரி|बैटरी)$/u,
    prompt: { hi: 'बैटरी की खपत कैसे देखें?', en: 'Where can I see battery usage?', ta: 'பேட்டரி பயன்பாட்டை எங்கே பார்க்கலாம்?', hinglish: 'Battery usage kahan dikhega?' },
    replies: {
      hi: ['सेटिंग में बैटरी अनुभाग खोलें। वहाँ चार्ज और बिजली की खपत दिख सकती है।', 'बैटरी उपयोग में देखें कि कौन सा ऐप कितनी बिजली ले रहा है।', 'बैटरी की स्थिति और उसे बदलने की जानकारी के लिए निर्माता की गाइड देखें।'],
      en: ['Your operating system’s battery settings may show charge level and power usage.', 'Look for the battery usage section to review how much power individual apps use.', 'For battery health and replacement information, consult the manufacturer’s support documentation for your model.'],
      ta: ['உங்கள் இயங்குதளத்தின் பேட்டரி அமைப்புகளில் சார்ஜ் அளவு மற்றும் மின் பயன்பாட்டைப் பார்க்கலாம்.', 'செயலிகளின் மின் பயன்பாட்டைப் பார்க்க பேட்டரி பயன்பாடு பகுதியைத் தேர்ந்தெடுக்கவும்.', 'பேட்டரி நிலை பற்றிய மாடலுக்குரிய தகவலுக்கு தயாரிப்பாளரின் வழிகாட்டியைப் பார்க்கவும்.'],
      hinglish: ['Operating system ki battery settings mein charge level aur power usage mil sakta hai.', 'Battery usage section mein apps ka power usage dekhiye.', 'Battery health ki model-specific jaankari ke liye manufacturer ki support documentation dekhiye.'],
    },
  },
  {
    id: 'performance',
    match: /^(?:(?:my )?laptop (?:is |is running )?slow|slow|lag|(?:laptop )?performance|memory|செயல்திறன்|लैपटॉप धीमा है)$/u,
    prompt: { hi: 'लैपटॉप की गति कैसे जाँचें?', en: 'How can I check laptop performance?', ta: 'லேப்டாப் செயல்திறனை எப்படிப் பார்க்கலாம்?', hinglish: 'Laptop slow hai, performance kaise check karu?' },
    replies: {
      hi: ['टास्क मैनेजर में प्रोसेसर और मेमोरी का उपयोग देखें।', 'देखें कि कौन से ऐप सबसे ज़्यादा मेमोरी ले रहे हैं।', 'सेटिंग में खाली स्टोरेज जाँचें और निर्माता की गाइड देखें।'],
      en: ['Your operating system’s activity or task monitor can show processor and memory usage.', 'Review the resource usage display to see which running applications use the most memory.', 'You can also check available storage in system settings and consult your device’s official performance guide.'],
      ta: ['உங்கள் இயங்குதளத்தின் செயல்பாட்டு கண்காணிப்பில் செயலி மற்றும் நினைவகப் பயன்பாட்டைப் பார்க்கலாம்.', 'எந்த செயலி அதிக நினைவகத்தைப் பயன்படுத்துகிறது என்று கண்காணிப்பில் பார்க்கவும்.', 'அமைப்புகளில் சேமிப்பக இடத்தைப் பார்த்து அதிகாரப்பூர்வ வழிகாட்டியைப் படிக்கவும்.'],
      hinglish: ['Operating system ke task ya activity monitor mein processor aur memory usage dekhiye.', 'Resource usage mein dekhiye kaunse apps sabse zyada memory use kar rahe hain.', 'System settings mein available storage check karein aur official performance guide dekhein.'],
    },
  },
  {
    id: 'bluetooth',
    match: /^(?:bluetooth(?: pairing| settings| not working)?|pair headphones|ब्लूटूथ|புளூடூத்)$/u,
    prompt: { en: 'How do I pair a Bluetooth device?', hi: 'ब्लूटूथ डिवाइस कैसे जोड़ें?', ta: 'புளூடூத் சாதனத்தை இணைப்பது எப்படி?', hinglish: 'Bluetooth device kaise pair karun?' },
    replies: {
      en: ['Open Bluetooth settings in Windows and turn Bluetooth on.', 'Put your accessory in pairing mode and choose Add device.', 'Choose Bluetooth and select your accessory. Check its manual if it does not appear.'],
      hi: ['Windows की ब्लूटूथ सेटिंग में ब्लूटूथ चालू करें।', 'डिवाइस को पेयरिंग मोड में रखें और डिवाइस जोड़ने का विकल्प चुनें।', 'ब्लूटूथ चुनकर अपना डिवाइस चुनें। अगर वह नहीं दिखता तो उसकी गाइड देखें।'],
      ta: ['Windows அமைப்புகளில் புளூடூத்தை இயக்கவும்.', 'சாதனத்தை இணைத்தல் முறையில் வைத்து, சாதனத்தைச் சேர்க்கும் விருப்பத்தைத் தேர்வு செய்யவும்.', 'புளூடூத்தைத் தேர்வு செய்து உங்கள் சாதனத்தைத் தேர்ந்தெடுக்கவும். அது தெரியவில்லை என்றால் கையேட்டைப் பார்க்கவும்.'],
      hinglish: ['Windows settings mein Bluetooth on karein.', 'Accessory ko pairing mode mein rakhein aur Add device chunein.', 'Bluetooth ke baad apni accessory chunein. Na dikhe toh uski guide dekhein.'],
    },
  },
  {
    id: 'audio',
    match: /^(?:audio|sound|no sound|no audio|sound not working|speakers?|volume|ऑडियो|आवाज़|ஒலி)$/u,
    prompt: { en: 'Why is there no sound?', hi: 'ऑडियो कैसे जाँचें?', ta: 'ஒலி வரவில்லை, என்ன செய்வது?', hinglish: 'Sound nahi aa raha, kya karun?' },
    replies: {
      en: ['Check the taskbar volume and make sure sound is not muted.', 'In System settings, open Sound and check the selected output device.', 'Check the app volume in Volume mixer and try another audio clip.'],
      hi: ['टास्कबार पर वॉल्यूम जाँचें और देख लें कि आवाज़ म्यूट नहीं है।', 'सिस्टम सेटिंग में साउंड खोलकर चुना हुआ आउटपुट डिवाइस देखें।', 'वॉल्यूम मिक्सर में ऐप की आवाज़ जाँचें और दूसरा ऑडियो चलाएँ।'],
      ta: ['பணிப்பட்டியில் ஒலியளவைப் பார்த்து ஒலி முடக்கப்படவில்லை என்பதை உறுதி செய்யவும்.', 'கணினியின் ஒலி அமைப்புகளில் தேர்ந்தெடுத்த வெளியீட்டுச் சாதனத்தைச் சரிபார்க்கவும்.', 'ஒலிக் கலவையில் செயலியின் ஒலியளவைப் பார்த்து வேறு ஒலிக்கோப்பை இயக்கவும்.'],
      hinglish: ['Taskbar par volume dekhein aur check karein ki sound mute toh nahi hai.', 'System settings mein Sound kholkar output device check karein.', 'Volume mixer mein app ka volume dekhein aur doosra audio clip chalaayein.'],
    },
  },
  {
    id: 'storage',
    match: /^(?:storage(?: full)?|disk space|low disk space|free space|drive space|स्टोरेज|சேமிப்பகம்)$/u,
    prompt: { en: 'How do I check free storage?', hi: 'स्टोरेज में खाली जगह कैसे देखें?', ta: 'சேமிப்பகத்தில் காலி இடத்தை எப்படிப் பார்ப்பது?', hinglish: 'Storage mein free space kaise dekhu?' },
    replies: {
      en: ['Open Settings, then System and Storage to review disk usage.', 'Check which categories take up the most space.', 'Review cleanup suggestions carefully. Back up important files before removing anything.'],
      hi: ['सेटिंग में सिस्टम और फिर स्टोरेज खोलें।', 'देखें कि कौन सी श्रेणी सबसे ज़्यादा जगह ले रही है।', 'सफ़ाई के सुझाव जाँचें। कुछ हटाने से पहले ज़रूरी फ़ाइलों का बैकअप लें।'],
      ta: ['அமைப்புகளில் கணினி பகுதியைத் திறந்து சேமிப்பகத்தைப் பார்க்கவும்.', 'எந்த வகைக் கோப்புகள் அதிக இடம் எடுக்கின்றன என்று பார்க்கவும்.', 'அகற்றுவதற்கான பரிந்துரைகளைப் படிக்கவும். எதையும் நீக்கும் முன் முக்கியக் கோப்புகளை நகலெடுக்கவும்.'],
      hinglish: ['Settings mein System aur phir Storage kholein.', 'Dekhein kaunsi category sabse zyada jagah le rahi hai.', 'Cleanup suggestions dhyan se padhein. Delete karne se pehle zaroori files ka backup lein.'],
    },
  },
  {
    id: 'windows-update',
    match: /^(?:windows updates?(?: failed| not working)?|check for updates|updates?|विंडोज अपडेट|விண்டோஸ் புதுப்பிப்பு)$/u,
    prompt: { en: 'How do I check for Windows updates?', hi: 'विंडोज अपडेट कैसे जाँचें?', ta: 'விண்டோஸ் புதுப்பிப்புகளை எப்படிச் சரிபார்ப்பது?', hinglish: 'Windows Update kaise check karun?' },
    replies: {
      en: ['Open Windows Update in Settings and check for updates.', 'If an update fails, check your internet connection and available drive space.', 'Note the error code and try the Windows Update troubleshooter in Get Help.'],
      hi: ['सेटिंग में Windows Update खोलकर अपडेट जाँचें।', 'अपडेट विफल होने पर इंटरनेट और ड्राइव की खाली जगह जाँचें।', 'त्रुटि कोड लिख लें और Get Help में Windows Update का समस्या निवारक चलाएँ।'],
      ta: ['அமைப்புகளில் Windows Update பகுதியைத் திறந்து புதுப்பிப்புகளைச் சரிபார்க்கவும்.', 'புதுப்பிப்பு தோல்வியடைந்தால் இணைய இணைப்பையும் காலி இடத்தையும் சரிபார்க்கவும்.', 'பிழைக் குறியீட்டைக் குறித்துக்கொண்டு Get Help வழியாக Windows Update சிக்கல் தீர்க்கும் கருவியை இயக்கவும்.'],
      hinglish: ['Settings mein Windows Update kholkar updates check karein.', 'Update fail ho toh internet connection aur drive ki khaali jagah dekhein.', 'Error code note karein aur Get Help mein Windows Update troubleshooter chalaayein.'],
    },
  },
].map(topic => ({ ...topic, label: getSource(topic.id).category })));
const TEXT = {
  hi: {
    welcome: 'नमस्ते! वाई-फ़ाई, बैटरी या लैपटॉप की गति के बारे में पूछें। फिर पूछें “आगे क्या?”',
    fallback: 'इस सवाल का पक्का जवाब मेरे पास नहीं है। नीचे दिए गए विषयों में से कोई सवाल चुनें।',
    finished: 'इस विषय का आखिरी उदाहरण पूरा हुआ। अब दूसरा विषय चुनें।',
    unsafe: 'इस समस्या के लिए अपने उपकरण के निर्माता या किसी योग्य तकनीशियन से संपर्क करें।',
    follow: 'आगे क्या?',
  },
  en: {
    welcome: 'Hi! Choose one of seven Windows topics or type a short question. You can also ask “What next?” to preview a follow-up.',
    fallback: 'I don’t have a verified answer to that question. Try a suggested question.',
    finished: 'That is the last sample in this topic. You can choose another topic from the suggestions.',
    unsafe: 'This issue is outside the sample guide. Please contact your device manufacturer or qualified support before attempting repairs.',
    follow: 'What next?',
  },
  ta: {
    welcome: 'வணக்கம்! வைஃபை, பேட்டரி பயன்பாடு அல்லது செயல்திறன் பற்றி கேளுங்கள். தொடர்ந்து கேட்க “அடுத்து என்ன?” என்று கேளுங்கள்.',
    fallback: 'இந்த மாதிரி வைஃபை, பேட்டரி மற்றும் செயல்திறன் பற்றிய கேள்விகளுக்கு மட்டுமே பதிலளிக்கும். இதற்கான உறுதியான பதில் இல்லை. பரிந்துரைக்கப்பட்ட கேள்வியைத் தேர்ந்தெடுக்கவும்.',
    finished: 'இந்தத் தலைப்புக்கான மாதிரி முடிந்தது. வேறு தலைப்பைத் தேர்வு செய்யலாம்.',
    unsafe: 'இந்தக் கேள்விக்கு மாதிரி வழிகாட்டியில் தகவல் இல்லை. தகுதியான தொழில்நுட்ப உதவியை அணுகவும்.',
    follow: 'அடுத்து என்ன?',
  },
  hinglish: {
    welcome: 'Namaste! Wi-Fi, battery usage ya performance ke baare mein poochhiye. Follow-up ke liye “Ab kya?” likhiye.',
    fallback: 'Is sawaal ka verified answer nahi hai. Suggested question chuniye.',
    finished: 'Is topic ka aakhri sample tha. Koi doosra topic choose kar sakte hain.',
    unsafe: 'Yeh issue sample guide ke scope mein nahi hai. Repair ke liye qualified support se baat karein.',
    follow: 'Ab kya?',
  },
};
export const initialContext = () => ({ topic: null, step: 0 });
const normalizeLanguage = (value) => Object.hasOwn(TEXT, value) ? value : 'en';
export const demoWelcome = (lang) => TEXT[normalizeLanguage(lang)].welcome;
export const demoPrompts = (lang, context) => {
  const l = normalizeLanguage(lang);
  const questions = DEMO_TOPICS.map(t => t.prompt[l]);
  if (context.topic !== null) questions.push(TEXT[l].follow);
  return questions;
};
const normalize = value => String(value).normalize('NFKC').toLowerCase().replace(/[\s‐‑‒–—−-]+/g, ' ').trim().replace(/[?.,!।]+$/u, '');
export function demoReply(question, lang, context = initialContext()) {
  const l = normalizeLanguage(lang);
  const input = normalize(question);
  // Escalate out-of-scope physical/electrical hazards instead of matching a routine topic.
  if (/smok|burn|fire|sparks?|shock|swoll|overheat|explos|புகை|நெருப்பு|வீக்க|धुआ|आग(?![\p{L}\p{M}])|jal raha/u.test(input)) {
    return { text: TEXT[l].unsafe, source: null, context: initialContext() };
  }
  const follow = /^(what next|next|what should i do next|and then|அடுத்து( என்ன)?|ab kya|aage|फिर|अगला|आगे क्या)$/u.test(input);
  // Accept the scripted prompts and narrow aliases. A topic word alone within
  // an unrelated request (e.g. battery warranty price) is insufficient.
  const matched = DEMO_TOPICS.find(t =>
    t.match.test(input) || Object.values(t.prompt).some(p => normalize(p) === input));
  const topic = matched || (follow ? DEMO_TOPICS.find(t => t.id === context.topic) : null);
  if (!topic) return { text: TEXT[l].fallback, source: null, context: initialContext() };
  const index = follow && topic.id === context.topic ? context.step + 1 : 0;
  const text = topic.replies[l][index];
  if (!text) return { text: TEXT[l].finished, source: null, context: initialContext() };
  return { text, source: 'Sample guide · ' + topic.label, context: { topic: topic.id, step: index } };
}
