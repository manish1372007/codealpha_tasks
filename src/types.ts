export interface Language {
  code: string;
  name: string;
  nativeName: string;
}

export interface TranslationRequest {
  text: string;
  sourceLang: string; // 'auto' or ISO code
  targetLang: string; // ISO code
}

export interface TranslationResponse {
  translatedText: string;
  detectedSourceLanguage: string;
  detectedLanguageName: string;
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  text: string;
  translatedText: string;
  sourceLang: string;
  targetLang: string;
  sourceLangName: string;
  targetLangName: string;
}
