# ULTRON AI — Phase 1–3 (Mobile Web)

**THINK. ANALYZE. EXECUTE.**

यह ZIP आपके पुराने Phase 1–2 प्रोजेक्ट का अपडेट है। इसमें डैशबोर्ड, Gemini AI चैट और नया Voice Assistant शामिल है।

## अब क्या काम करता है
- मोबाइल-फ्रेंडली लाल-काला डैशबोर्ड।
- Gemini AI चैट: हिंदी/English, streaming जवाब, chat history, copy और stop।
- Tasks और Settings: इस ब्राउज़र में सेव।
- Voice Assistant: माइक से हिंदी/English सवाल पहचानना, Gemini को भेजना और जवाब बोलकर सुनाना (ब्राउज़र सपोर्ट पर निर्भर)।
- Gemini API key केवल सर्वर environment variable में रहती है।

## Voice इस्तेमाल करना
1. वेबसाइट को Android Chrome में HTTPS लिंक से खोलें।
2. Settings में API connection और access code जाँचें।
3. Voice Assistant खोलें और Microphone permission Allow करें।
4. “बोलना शुरू करें” दबाएँ, सवाल बोलें।
5. पहचाना हुआ सवाल दिखेगा; “इस सवाल को भेजें” दबाएँ। ULTRON जवाब देगा और voice reply चालू होने पर पढ़कर सुनाएगा।

**सीमा:** साधारण वेबसाइट/मोबाइल ब्राउज़र Chrome बंद होने या स्क्रीन ऑफ होने पर लगातार सुन नहीं सकता। “Hey ULTRON” wake word, background listening और Android के अन्य apps को नियंत्रित करना इस ZIP में शामिल नहीं है। इसके लिए बाद में native Android app, foreground service और Android permissions की जरूरत होगी। Speech recognition हर browser/device पर उपलब्ध नहीं होती।

## Deploy
इस प्रोजेक्ट को चलाने के लिए Node.js 20.9+ और Vercel/GitHub जैसे hosting विकल्प चाहिए।

1. ZIP extract करें।
2. पूरा `ultron-ai` folder GitHub repository के root में upload करें (package.json root में होना चाहिए)।
3. Vercel में repository import करें।
4. Environment Variables में:
   - `GEMINI_API_KEY` = Google AI Studio की Gemini API key
   - `ACCESS_CODE` = अपना निजी access code (वैकल्पिक नहीं; सार्वजनिक साइट पर ज़रूर रखें)
   - `GEMINI_MODEL` = Google AI Studio में उपलब्ध model ID; project default भी सेट कर سکتا ہے۔
5. Deploy करें, वेबसाइट खोलें और Settings → Test connection से जाँचें।

## सुरक्षा और खर्च
- Gemini key को कभी frontend, GitHub या chat में paste न करें। केवल hosting provider के server environment variables में रखें।
- API usage Google account की quota/billing conditions के अधीन है।
- Chats और tasks अभी browser के local storage में हैं; login या cloud sync नहीं है।
- सार्वजनिक रूप से deploy करने से पहले access code सेट करें।

## लोकल रन
`.env.example` को `.env.local` नाम से copy करें और उसमें `GEMINI_API_KEY` तथा `ACCESS_CODE` भरें। फिर:
```bash
npm install
npm run dev
```
और `http://localhost:3000` खोलें।
