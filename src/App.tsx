import React, { useState, useEffect, useRef } from 'react';
import { 
  ArrowLeftRight, 
  Copy, 
  Check, 
  Trash2, 
  Volume2, 
  VolumeX, 
  Sparkles, 
  Loader2, 
  AlertCircle
} from 'lucide-react';
import { LANGUAGES, getLanguageName } from './languages';
import { HistoryItem } from './types';
import LanguageSelector from './components/LanguageSelector';
import TranslationHistory from './components/TranslationHistory';
import FeatureHighlights from './components/FeatureHighlights';
import StatsDashboard from './components/StatsDashboard';

export default function App() {
  // Theme & State
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  const [glassActive, setGlassActive] = useState<boolean>(() => {
    const saved = localStorage.getItem('glass_active');
    return saved === null ? true : saved === 'true';
  });

  useEffect(() => {
    localStorage.setItem('glass_active', String(glassActive));
  }, [glassActive]);

  const [inputText, setInputText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  
  // Persisted source and target language selection
  const [sourceLang, setSourceLang] = useState<string>(() => {
    const saved = localStorage.getItem('source_lang');
    return saved || 'auto';
  });
  
  const [targetLang, setTargetLang] = useState<string>(() => {
    const saved = localStorage.getItem('target_lang');
    return saved || 'es';
  });

  const [detectedLang, setDetectedLang] = useState<{ code: string; name: string } | null>(null);

  // Sync chosen origin/destination languages to local storage
  useEffect(() => {
    localStorage.setItem('source_lang', sourceLang);
  }, [sourceLang]);

  useEffect(() => {
    localStorage.setItem('target_lang', targetLang);
  }, [targetLang]);

  // Handle source/target changes smartly to prevent translation conflict
  const updateSourceLang = (code: string) => {
    setSourceLang(code);
    if (code !== 'auto' && code.toLowerCase() === targetLang.toLowerCase()) {
      const fallback = code.toLowerCase() === 'en' ? 'es' : 'en';
      setTargetLang(fallback);
    }
    setDetectedLang(null);
  };

  const updateTargetLang = (code: string) => {
    setTargetLang(code);
    if (code.toLowerCase() === sourceLang.toLowerCase()) {
      const fallback = code.toLowerCase() === 'en' ? 'es' : 'en';
      setSourceLang(fallback);
    }
  };
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>(() => {
    const saved = localStorage.getItem('translation_history');
    return saved ? JSON.parse(saved) : [];
  });

  // State for copiers
  const [copiedInput, setCopiedInput] = useState(false);
  const [copiedOutput, setCopiedOutput] = useState(false);

  // Speech synthesis states
  const [inputIsSpeaking, setInputIsSpeaking] = useState(false);
  const [outputIsSpeaking, setOutputIsSpeaking] = useState(false);
  const speechUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Apply dark mode theme class
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  // Sync translation history to localStorage
  useEffect(() => {
    localStorage.setItem('translation_history', JSON.stringify(history));
  }, [history]);

  // Translate request implementation
  const handleTranslate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim()) {
      setError('Please enter some text to translate.');
      return;
    }

    setLoading(true);
    setError(null);
    setDetectedLang(null);

    try {
      const response = await fetch('/api/translate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: inputText,
          sourceLang,
          targetLang,
          sourceLangName: sourceLang === 'auto' ? 'Auto Detect' : getLanguageName(sourceLang),
          targetLangName: getLanguageName(targetLang),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Translation request failed.');
      }

      setTranslatedText(data.translatedText);

      // Handle translation detection metadata
      if (sourceLang === 'auto') {
        setDetectedLang({
          code: data.detectedSourceLanguage,
          name: data.detectedLanguageName,
        });
      }

      // Add to history list to offer secure logs
      const newHistoryItem: HistoryItem = {
        id: Math.random().toString(36).substring(2, 9),
        timestamp: Date.now(),
        text: inputText,
        translatedText: data.translatedText,
        sourceLang: sourceLang === 'auto' ? data.detectedSourceLanguage : sourceLang,
        targetLang: targetLang,
        sourceLangName: sourceLang === 'auto' ? data.detectedLanguageName : getLanguageName(sourceLang),
        targetLangName: getLanguageName(targetLang),
      };

      setHistory((prev) => [newHistoryItem, ...prev].slice(0, 100)); // cap at 100 logs

    } catch (err: any) {
      setError(err.message || 'Connecting to translate engine failed. Ensure your internet connection is active.');
    } finally {
      setLoading(false);
    }
  };

  // Language swapping utility
  const handleSwapLanguages = () => {
    if (sourceLang === 'auto') {
      // If auto detect is on, swap to the target's code (or English fallback)
      setSourceLang(targetLang);
      setTargetLang('en');
    } else {
      const temp = sourceLang;
      setSourceLang(targetLang);
      setTargetLang(temp);
    }
    // Swap text values too for a premium seamless workflow
    if (translatedText) {
      const tempText = inputText;
      setInputText(translatedText);
      setTranslatedText(tempText);
    }
  };

  // Clipboard copies
  const handleCopyInput = async () => {
    if (!inputText) return;
    try {
      await navigator.clipboard.writeText(inputText);
      setCopiedInput(true);
      setTimeout(() => setCopiedInput(false), 2000);
    } catch (err) {
      // Copy failed silently
    }
  };

  const handleCopyOutput = async () => {
    if (!translatedText) return;
    try {
      await navigator.clipboard.writeText(translatedText);
      setCopiedOutput(true);
      setTimeout(() => setCopiedOutput(false), 2000);
    } catch (err) {
      // Copy failed silently
    }
  };

  // Text-to-Speech logic (Expressive voice playback using SpeechSynthesis)
  const handlePlaySpeech = (textToPlay: string, langCode: string, isInput: boolean) => {
    if (!textToPlay) return;

    // Check if speech synthesis is currently playing or paused
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
      setInputIsSpeaking(false);
      setOutputIsSpeaking(false);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(textToPlay);
    
    // Choose appropriate voice
    const voices = window.speechSynthesis.getVoices();
    const matchedVoice = voices.find(v => 
      v.lang.toLowerCase().replace('_', '-').startsWith(langCode.toLowerCase())
    );

    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }

    utterance.onend = () => {
      if (isInput) setInputIsSpeaking(false);
      else setOutputIsSpeaking(false);
    };

    utterance.onerror = () => {
      if (isInput) setInputIsSpeaking(false);
      else setOutputIsSpeaking(false);
    };

    if (isInput) {
      setInputIsSpeaking(true);
    } else {
      setOutputIsSpeaking(true);
    }

    speechUtteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  };

  const handleStopAllSpeech = () => {
    window.speechSynthesis.cancel();
    setInputIsSpeaking(false);
    setOutputIsSpeaking(false);
  };

  // Reset entire translation board
  const handleReset = () => {
    setInputText('');
    setTranslatedText('');
    setDetectedLang(null);
    setError(null);
    handleStopAllSpeech();
  };

  // Load voices early to ensure SpeechSynthesisUtterance functions accurately
  useEffect(() => {
    window.speechSynthesis.getVoices();
  }, []);

  // Restore history item to active screen state
  const handleSelectHistory = (item: HistoryItem) => {
    setInputText(item.text);
    setTranslatedText(item.translatedText);
    setSourceLang(item.sourceLang);
    setTargetLang(item.targetLang);
    setDetectedLang(null);
    setError(null);
    // Smooth scroll to top translation card workspace on trigger
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Remove individual item from logs list
  const handleDeleteHistoryItem = (id: string) => {
    setHistory((prev) => prev.filter(item => item.id !== id));
  };

  return (
    <div className="min-h-screen bg-white dark:bg-gradient-to-br dark:from-[#030008] dark:via-[#090212] dark:to-[#020104] transition-colors duration-500 pb-16 relative overflow-hidden">
      {/* Dynamic top gradient ribbon linking Blue, Purple, Indigo, and White/Black elements */}
      <div className="h-1.5 w-full bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-500 dark:from-blue-400 dark:via-purple-500 dark:to-white" />

      {/* Unique Cosmic Light Overlays: Composing Blue, White, Black, and Purple */}
      {/* 1. Nebula Royal Purple Intensity Glow */}
      <div className="absolute top-[-5%] left-[-10%] w-[55%] h-[55%] rounded-full bg-purple-600/15 dark:bg-purple-700/20 blur-[130px] pointer-events-none animate-pulse duration-10000 hidden dark:block" />
      
      {/* 2. Cyber Sapphire Blue Core Glow */}
      <div className="absolute top-[25%] right-[-10%] w-[65%] h-[65%] rounded-full bg-blue-500/15 dark:bg-blue-600/15 blur-[165px] pointer-events-none hidden dark:block" />
      
      {/* 3. Luminous Specular Pure White Reflection Area (for liquid glass backlighting) */}
      <div className="absolute top-[12%] left-[30%] w-[35%] h-[35%] rounded-full bg-white/30 dark:bg-white/5 blur-[105px] pointer-events-none hidden dark:block" />
      
      {/* 4. Deep Obsidian Shadow Void (for dramatic black contrast and high layout clarity) */}
      <div className="absolute bottom-[-15%] right-[10%] w-[45%] h-[45%] rounded-full bg-slate-950/25 dark:bg-black/95 blur-[140px] pointer-events-none hidden dark:block" />

      {/* 5. Violet Glow Core */}
      <div className="absolute bottom-[-5%] left-[-5%] w-[40%] h-[40%] rounded-full bg-violet-500/10 dark:bg-violet-600/15 blur-[110px] pointer-events-none hidden dark:block" />

      {/* Top Professional Header Navigation */}
      <header className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 relative z-10">
        <div className="flex items-center justify-between border-b border-slate-200/60 dark:border-slate-800 pb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-tr from-blue-600 via-purple-600 to-indigo-500 rounded-xl flex items-center justify-center text-white shadow-md shadow-blue-500/20">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-black tracking-tight bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-650 dark:from-blue-400 dark:via-purple-350 dark:to-white bg-clip-text text-transparent">
                  Language Translator
                </span>
              </div>
              <p className="hidden sm:block text-xs font-semibold text-slate-400 dark:text-slate-500">
                AI contextual language translation dashboard
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
          </div>
        </div>
      </header>

      {/* Main Container Layout */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 relative z-10">
        {/* Core Workspace Selector Bar and Interaction Board */}
        <section className={`p-6 sm:p-8 transition-all duration-500 ${
          glassActive
            ? 'glass'
            : 'bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-xl'
        }`}>
          
          {/* selectors routing: Source Language Dropdown <- SWAP -> Target Language Dropdown */}
          <div 
            style={{ zIndex: 40 }} 
            className="relative flex flex-col sm:flex-row sm:items-center gap-4 border-b border-slate-100 dark:border-slate-750 pb-6 mb-6"
          >
            <div className="flex-1 flex flex-col sm:flex-row items-center gap-4">
              <LanguageSelector 
                selectedCode={sourceLang} 
                onChange={updateSourceLang}
                allowAuto={true}
                label="Translate From"
              />

              <button
                type="button"
                onClick={handleSwapLanguages}
                title="Swap origin and target languages"
                className="p-3 bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-500 hover:text-blue-500 dark:text-slate-400 dark:hover:text-blue-400 shadow-sm transition-all rotate-0 hover:rotate-180 duration-300 ease-in-out cursor-pointer self-center"
              >
                <ArrowLeftRight className="w-5 h-5" />
              </button>

              <LanguageSelector 
                selectedCode={targetLang} 
                onChange={updateTargetLang}
                excludeCode={sourceLang === 'auto' ? undefined : sourceLang}
                label="Translate To"
              />
            </div>

            {/* Top Toolbar quick button triggers */}
            <div className="flex items-center gap-2 self-end sm:self-center mt-3 sm:mt-0">
              <button
                type="button"
                onClick={handleReset}
                className="px-4 h-11 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors cursor-pointer"
              >
                Reset Board
              </button>

              <button
                type="button"
                onClick={() => handleTranslate()}
                disabled={loading || !inputText.trim()}
                className="h-11 px-6 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:via-indigo-700 hover:to-purple-700 text-white font-bold rounded-xl shadow-lg shadow-blue-500/20 dark:shadow-purple-500/10 hover:shadow-xl transition-all flex items-center gap-2 disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Translating...
                  </>
                ) : (
                  <>
                    Translate
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Validation Notification banner */}
          {error && (
            <div className="mb-6 p-4 bg-rose-50 dark:bg-rose-950/20 rounded-2xl border border-rose-100 dark:border-rose-900/30 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-rose-800 dark:text-rose-300">Action Limit Error</p>
                <p className="text-xs text-rose-600 dark:text-rose-400 mt-0.5">{error}</p>
              </div>
            </div>
          )}

          {/* Translation side-by-side Layout blocks */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            
            {/* BLOCK 1: INPUT COMPONENT */}
            <div className="flex flex-col h-full">
              <div className="flex justify-between items-center mb-2">
                <label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                  {sourceLang === 'auto' ? 'Source Text (Detection Active)' : `${getLanguageName(sourceLang)} Source`}
                </label>
                <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                  {inputText.length} / 5000 characters
                </span>
              </div>

              <div className="relative flex-1 group">
                <textarea
                  placeholder="Type or paste the phrases you want to translate..."
                  value={inputText}
                  maxLength={5000}
                  onChange={(e) => {
                    setInputText(e.target.value);
                    if (error) setError(null);
                  }}
                  className={`w-full min-h-[300px] h-full p-5 border rounded-2xl outline-none transition-all resize-none text-base leading-relaxed ${
                    glassActive
                      ? 'bg-white/10 dark:bg-slate-900/60 border-white/20 dark:border-slate-800 text-slate-800 dark:text-slate-100 placeholder-slate-400/80 focus:bg-white/15 dark:focus:bg-slate-900/80 focus:border-white/40'
                      : 'bg-slate-50/50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10'
                  }`}
                />

                {inputText && (
                  <button
                    onClick={() => setInputText('')}
                    title="Clear text"
                    className="absolute top-4 right-4 p-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* INPUT Control Toolbar buttons */}
              <div className="flex items-center gap-2 mt-4 py-2 border-t border-slate-100 dark:border-slate-750">
                <button
                  type="button"
                  onClick={handleCopyInput}
                  disabled={!inputText}
                  title="Copy original code snippet"
                  className="p-2.5 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 bg-slate-100/60 hover:bg-slate-200/50 dark:bg-slate-800/40 dark:hover:bg-slate-800 rounded-xl transition-all disabled:opacity-40 disabled:pointer-events-none cursor-pointer flex items-center gap-1.5 text-xs font-bold"
                >
                  {copiedInput ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-500" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Copy
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handlePlaySpeech(inputText, sourceLang === 'auto' ? 'en' : sourceLang, true)}
                  disabled={!inputText}
                  title="Read aloud original text"
                  className={`p-2.5 bg-slate-105/60 rounded-xl text-slate-500 hover:text-slate-750 dark:text-slate-400 dark:hover:text-slate-200 bg-slate-100/60 hover:bg-slate-200/50 dark:bg-slate-800/40 dark:hover:bg-slate-800 transition-all disabled:opacity-40 disabled:pointer-events-none cursor-pointer flex items-center gap-1.5 text-xs font-bold ${
                    inputIsSpeaking ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' : ''
                  }`}
                >
                  {inputIsSpeaking ? (
                    <>
                      <VolumeX className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      Stop
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-4 h-4" />
                      Listen
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* BLOCK 2: TRANSLATED OUTPUT COMPONENT */}
            <div className="flex flex-col h-full">
              <div className="flex justify-between items-center mb-2">
                <label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                  {getLanguageName(targetLang)} Translation
                </label>

                {/* Auto detected label badge */}
                {detectedLang && (
                  <span className="inline-flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-emerald-100 dark:border-emerald-900/10">
                    Detected: <strong className="font-extrabold">{detectedLang.name}</strong> ({detectedLang.code})
                  </span>
                )}
              </div>

              <div className="relative flex-1">
                {/* Loader screen overlay */}
                {loading && (
                  <div className="absolute inset-0 bg-white/75 dark:bg-slate-800/75 backdrop-blur-[1px] z-10 flex flex-col items-center justify-center gap-3 rounded-2xl">
                    <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
                    <p className="text-xs font-bold text-slate-500 dark:text-slate-400 tracking-wider uppercase animate-pulse">Computing translation...</p>
                  </div>
                )}

                <div className={`w-full min-h-[300px] h-full p-5 border rounded-2xl text-base leading-relaxed break-words whitespace-pre-wrap ${
                  glassActive
                    ? 'bg-white/10 dark:bg-slate-900/60 border-white/20 dark:border-slate-800 text-slate-800 dark:text-slate-100'
                    : 'bg-slate-50/50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
                } ${
                  !translatedText ? 'text-slate-400/80 dark:text-slate-500 italic flex items-center justify-center text-center px-8' : ''
                }`}>
                  {translatedText ? (
                    translatedText
                  ) : (
                    <div className="space-y-2">
                      <p className="not-italic text-sm font-semibold text-slate-400 dark:text-slate-500">Translation output will generate here...</p>
                      <p className="not-italic text-xs font-medium text-slate-400/60 dark:text-slate-650">Select target dial, write input phrases, and click Translate.</p>
                    </div>
                  )}
                </div>
              </div>

              {/* OUTPUT Control Toolbar buttons */}
              <div className="flex items-center gap-2 mt-4 py-2 border-t border-slate-100 dark:border-slate-750">
                <button
                  type="button"
                  onClick={handleCopyOutput}
                  disabled={!translatedText}
                  title="Copy translated output text"
                  className="p-2.5 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 bg-slate-100/60 hover:bg-slate-200/50 dark:bg-slate-800/40 dark:hover:bg-slate-800 rounded-xl transition-all disabled:opacity-40 disabled:pointer-events-none cursor-pointer flex items-center gap-1.5 text-xs font-bold"
                >
                  {copiedOutput ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-500" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Copy Translation
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handlePlaySpeech(translatedText, targetLang, false)}
                  disabled={!translatedText}
                  title="Read translation output aloud"
                  className={`p-2.5 text-slate-500 hover:text-slate-705 dark:text-slate-400 dark:hover:text-slate-200 bg-slate-100/60 hover:bg-slate-200/50 dark:bg-slate-800/40 dark:hover:bg-slate-800 transition-all disabled:opacity-40 disabled:pointer-events-none cursor-pointer flex items-center gap-1.5 text-xs font-bold ${
                    outputIsSpeaking ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' : ''
                  }`}
                >
                  {outputIsSpeaking ? (
                    <>
                      <VolumeX className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      Stop
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-4 h-4" />
                      Listen Aloud
                    </>
                  )}
                </button>
              </div>

            </div>

          </div>

        </section>

        {/* Section 2: Premium Features Highlights */}
        <FeatureHighlights />

        {/* Section 3: Statistics and Metrics Charts */}
        <StatsDashboard history={history} />

        {/* Section 4: Matching Core History Logs display */}
        <section className="mt-8">
          <TranslationHistory 
            history={history}
            onSelect={handleSelectHistory}
            onDelete={handleDeleteHistoryItem}
            onClearAll={() => setHistory([])}
          />
        </section>

      </main>

      {/* Page Footer decoration */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 text-center border-t border-slate-200/40 dark:border-slate-800 pt-8">
        <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 flex items-center justify-center gap-1.5 flex-wrap">
          <span>Language Translation platform</span>
          <span>•</span>
          <span>Local storage persistence</span>
        </p>
      </footer>
    </div>
  );
}
