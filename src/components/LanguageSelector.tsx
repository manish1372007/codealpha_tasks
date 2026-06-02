import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Search, Globe, Check } from 'lucide-react';
import { LANGUAGES } from '../languages';
import { Language } from '../types';

interface LanguageSelectorProps {
  selectedCode: string; // e.g., 'auto', 'en', 'es'
  onChange: (code: string) => void;
  excludeCode?: string;
  allowAuto?: boolean;
  label?: string;
}

export default function LanguageSelector({
  selectedCode = 'auto',
  onChange,
  excludeCode,
  allowAuto = false,
  label
}: LanguageSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter languages based on search query
  const filteredLanguages = LANGUAGES.filter(lang => 
    (!excludeCode || lang.code.toLowerCase() !== excludeCode.toLowerCase()) && 
    (lang.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
     lang.nativeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
     lang.code.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const selectedCodeSafe = selectedCode || 'auto';
  const selectedLanguage = selectedCodeSafe.toLowerCase() === 'auto' 
    ? { code: 'auto', name: 'Auto Detect', nativeName: 'Automatic Language' }
    : LANGUAGES.find(l => l.code.toLowerCase() === selectedCodeSafe.toLowerCase());

  return (
    <div className={`relative w-full sm:w-64 ${isOpen ? 'z-[100]' : 'z-10'}`} ref={dropdownRef}>
      <button
        type="button"
        id={`lang-sel-btn-${selectedCodeSafe}`}
        onClick={() => {
          setIsOpen(!isOpen);
          setSearchQuery('');
        }}
        className="w-full h-12 flex items-center justify-between px-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm hover:border-blue-500 dark:hover:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all text-left group"
      >
        <div className="flex items-center gap-3">
          <Globe className="w-5 h-5 text-slate-400 dark:text-slate-500 group-hover:text-blue-500 transition-colors" />
          <div className="min-w-0 flex-1">
            <span className="block text-xs text-slate-400 dark:text-slate-500 font-medium">
              {label || (allowAuto && selectedCodeSafe === 'auto' ? 'Source Language' : 'Language')}
            </span>
            <span className="block text-sm font-semibold text-slate-700 dark:text-slate-200 truncate">
              {selectedLanguage ? `${selectedLanguage.name} (${selectedLanguage.nativeName})` : 'Select Language'}
            </span>
          </div>
        </div>
        <ChevronDown className={`w-5 h-5 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute z-50 w-full mt-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="p-2 border-b border-slate-100 dark:border-slate-700/60 sticky top-0 bg-white dark:bg-slate-800 z-10">
            <div className="relative flex items-center">
              <Search className="absolute left-3 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search languages..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-9 pl-9 pr-4 bg-slate-50 dark:bg-slate-900 border border-transparent focus:border-blue-500 dark:focus:border-blue-400 focus:bg-white dark:focus:bg-slate-800 rounded-lg text-sm text-slate-700 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 outline-none transition-all"
              />
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto overscroll-contain py-1">
            {allowAuto && (
              <button
                type="button"
                onClick={() => {
                  onChange('auto');
                  setIsOpen(false);
                }}
                className={`w-full text-left px-4 py-2.5 text-sm flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors ${
                  selectedCodeSafe === 'auto' ? 'text-blue-600 dark:text-blue-400 font-medium bg-blue-50/50 dark:bg-blue-500/10' : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                  <span>Auto Detect (Detect Language)</span>
                </div>
                {selectedCodeSafe === 'auto' && <Check className="w-4 h-4 text-blue-500" />}
              </button>
            )}

            {filteredLanguages.map((lang) => (
              <button
                type="button"
                key={lang.code}
                onClick={() => {
                  onChange(lang.code);
                  setIsOpen(false);
                }}
                className={`w-full text-left px-4 py-2.5 text-sm flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors ${
                  selectedCodeSafe.toLowerCase() === lang.code.toLowerCase() ? 'text-blue-600 dark:text-blue-400 font-medium bg-blue-50/50 dark:bg-blue-500/10' : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                <div>
                  <span className="font-medium">{lang.name}</span>
                  <span className="text-xs text-slate-400 dark:text-slate-500 ml-2">({lang.nativeName})</span>
                </div>
                {selectedCodeSafe.toLowerCase() === lang.code.toLowerCase() && <Check className="w-4 h-4 text-blue-500" />}
              </button>
            ))}

            {filteredLanguages.length === 0 && (
              <div className="px-4 py-6 text-center text-sm text-slate-400 dark:text-slate-500">
                No languages found
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
