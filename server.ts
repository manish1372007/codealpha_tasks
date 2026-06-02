import express from 'express';
import dotenv from 'dotenv';
import { translate } from '@vitalets/google-translate-api';

dotenv.config();

const app = express();
app.use(express.json());

// Language code mapping for detection
const LANGUAGE_NAMES: Record<string, string> = {
  'auto': 'Auto Detect',
  'en': 'English',
  'es': 'Spanish',
  'fr': 'French',
  'de': 'German',
  'it': 'Italian',
  'pt': 'Portuguese',
  'ru': 'Russian',
  'ja': 'Japanese',
  'ko': 'Korean',
  'zh': 'Chinese',
  'hi': 'Hindi',
  'ar': 'Arabic',
  'bn': 'Bengali',
  'pa': 'Punjabi',
  'jw': 'Javanese',
  'vi': 'Vietnamese',
  'mr': 'Marathi',
  'tr': 'Turkish',
  'ta': 'Tamil',
  'gu': 'Gujarati',
  'pl': 'Polish',
  'uk': 'Ukrainian',
  'te': 'Telugu',
  'kn': 'Kannada',
  'ml': 'Malayalam',
  'th': 'Thai',
  'sv': 'Swedish',
  'nl': 'Dutch',
  'el': 'Greek',
  'cs': 'Czech',
  'ro': 'Romanian',
  'hu': 'Hungarian',
  'da': 'Danish',
  'fi': 'Finnish',
  'no': 'Norwegian',
  'he': 'Hebrew',
  'id': 'Indonesian',
  'ms': 'Malay',
  'fil': 'Filipino',
  'fa': 'Persian',
  'ur': 'Urdu',
  'bg': 'Bulgarian',
  'hr': 'Croatian',
  'sk': 'Slovak',
  'sl': 'Slovenian',
  'sr': 'Serbian',
  'ca': 'Catalan',
  'sq': 'Albanian',
  'et': 'Estonian',
  'lt': 'Lithuanian',
  'lv': 'Latvian',
  'mk': 'Macedonian',
  'ga': 'Irish',
  'cy': 'Welsh',
};

function getLanguageName(code: string): string {
  return LANGUAGE_NAMES[code] || code;
}

// Translation API Router
app.post('/api/translate', async (req, res) => {
  try {
    const { text, sourceLang, targetLang, sourceLangName, targetLangName } = req.body;

    if (!text || typeof text !== 'string') {
      return res.status(400).json({ error: 'Please enter some text to translate.' });
    }

    if (text.length > 5000) {
      return res.status(400).json({ error: 'Text exceeds maximum length of 5000 characters.' });
    }

    if (!targetLang || typeof targetLang !== 'string') {
      return res.status(400).json({ error: 'Target language selection is required.' });
    }

    // Use Google Translate API (free, no authentication required)
    const result = await translate(text, {
      from: sourceLang === 'auto' ? 'auto' : sourceLang,
      to: targetLang,
    });

    const translatedText = result.text;
    // Extract language code from the result
    const detectedLanguage = result.from?.lang || sourceLang || 'en';

    return res.json({
      translatedText: translatedText,
      detectedSourceLanguage: detectedLanguage,
      detectedLanguageName: getLanguageName(detectedLanguage),
    });

  } catch (error: any) {
    return res.status(500).json({ 
      error: 'Translation service temporarily unavailable. Please try again later.' 
    });
  }
});

// Configure Vite or Serve Static Files
const isProd = process.env.NODE_ENV === 'production';
const PORT = 3000; // Hardcoded container port

if (!isProd) {
  const { createServer } = await import('vite');
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
  });

  app.use(vite.middlewares);

  app.use('*', async (req, res, next) => {
    const url = req.originalUrl;
    try {
      const fs = await import('fs');
      let template = fs.readFileSync('./index.html', 'utf-8');
      template = await vite.transformIndexHtml(url, template);
      res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
    } catch (e) {
      vite.ssrFixStacktrace(e as Error);
      next(e);
    }
  });
} else {
  const path = await import('path');
  const expressStatic = (await import('express')).static;
  app.use(expressStatic(path.resolve('dist')));
  app.use('*', async (req, res) => {
    const path = await import('path');
    res.sendFile(path.resolve('dist/index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});
