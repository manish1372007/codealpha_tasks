import React, { useState } from 'react';
import { Clock, Trash2, Copy, ArrowRight, CornerDownLeft, Check, Search, Calendar, Download } from 'lucide-react';
import { HistoryItem } from '../types';

interface TranslationHistoryProps {
  history: HistoryItem[];
  onSelect: (item: HistoryItem) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

export default function TranslationHistory({
  history,
  onSelect,
  onDelete,
  onClearAll
}: TranslationHistoryProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredHistory = history.filter(item => 
    item.text.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.translatedText.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.sourceLangName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.targetLangName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCopy = async (id: string, text: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      // Copy failed silently
    }
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' - ' + date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const handleExportCSV = () => {
    if (history.length === 0) return;

    const escapeCSV = (str: string) => {
      if (!str) return '';
      const escaped = str.replace(/"/g, '""');
      if (escaped.includes(',') || escaped.includes('\n') || escaped.includes('"')) {
        return `"${escaped}"`;
      }
      return escaped;
    };

    const headers = ['Timestamp', 'Source Language', 'Target Language', 'Original Text', 'Translated Text'];
    
    const rows = history.map(item => [
      new Date(item.timestamp).toISOString(),
      item.sourceLangName,
      item.targetLangName,
      item.text,
      item.translatedText
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(escapeCSV).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `translation_history_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-xl overflow-hidden">
      <div className="p-5 border-b border-slate-100 dark:border-slate-700/60 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Clock className="w-5 h-5 text-blue-500" />
          <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">Translation History</h2>
          <span className="bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded-full text-xs font-semibold">
            {history.length}
          </span>
        </div>

        {history.length > 0 && (
          <div className="flex items-center gap-4 self-start sm:self-center">
            <button
              onClick={handleExportCSV}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Export History (CSV)
            </button>
            <span className="h-3 w-px bg-slate-200 dark:bg-slate-700"></span>
            <button
              onClick={onClearAll}
              className="text-xs font-semibold text-rose-500 hover:text-rose-600 dark:text-rose-400 dark:hover:text-rose-300 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Clear All History
            </button>
          </div>
        )}
      </div>

      <div className="p-4 bg-slate-50/50 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-700/50">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search through past translations..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full h-10 pl-10 pr-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-700 dark:text-slate-200 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/10 placeholder-slate-400 outline-none transition-all"
          />
        </div>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-700/60 max-h-96 overflow-y-auto scrollbar-thin">
        {filteredHistory.map((item) => (
          <div
            key={item.id}
            onClick={() => onSelect(item)}
            className="p-5 hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-all cursor-pointer group relative flex flex-col md:flex-row md:items-start justify-between gap-4"
          >
            {/* Context meta & Text body */}
            <div className="space-y-2 flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/40 px-2.5 py-1 rounded-full">
                  {item.sourceLangName}
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600" />
                <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/40 px-2.5 py-1 rounded-full">
                  {item.targetLangName}
                </span>
                <span className="text-[11px] text-slate-400 dark:text-slate-500 flex items-center gap-1 ml-auto">
                  <Calendar className="w-3 h-3" />
                  {formatDate(item.timestamp)}
                </span>
              </div>

              {/* Translation snippet details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-1 text-sm">
                <div>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mb-0.5 uppercase tracking-wider font-semibold">Original</p>
                  <p className="text-slate-700 dark:text-slate-300 break-words line-clamp-3 leading-relaxed">
                    {item.text}
                  </p>
                </div>
                <div className="border-t md:border-t-0 md:border-l border-slate-100 dark:border-slate-700/40 pt-2.5 md:pt-0 md:pl-3">
                  <p className="text-xs text-slate-400 dark:text-slate-500 mb-0.5 uppercase tracking-wider font-semibold">Translation</p>
                  <p className="text-slate-800 dark:text-slate-100 break-words line-clamp-3 font-medium leading-relaxed">
                    {item.translatedText}
                  </p>
                </div>
              </div>
            </div>

            {/* Quick action buttons on side */}
            <div className="flex items-center gap-1.5 self-end md:self-start md:opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                type="button"
                onClick={(e) => handleCopy(item.id, item.translatedText, e)}
                title="Copy Translation"
                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 bg-slate-50 dark:bg-slate-700/50 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
              >
                {copiedId === item.id ? (
                  <Check className="w-4 h-4 text-emerald-500" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(item.id);
                }}
                title="Delete translation"
                className="p-2 text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 bg-slate-50 dark:bg-slate-700/50 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-lg transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                title="Restore to workspace"
                className="p-2 text-blue-500 dark:text-blue-400 hover:text-blue-600 bg-slate-50 dark:bg-slate-700/50 hover:bg-blue-50 dark:hover:bg-blue-950/20 rounded-lg transition-colors cursor-pointer flex items-center gap-1 text-xs font-semibold"
              >
                <CornerDownLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Restore</span>
              </button>
            </div>
          </div>
        ))}

        {filteredHistory.length === 0 && (
          <div className="p-8 text-center text-slate-400 dark:text-slate-500">
            <Clock className="w-8 h-8 mx-auto stroke-1 mb-2 text-slate-300 dark:text-slate-600" />
            <p className="text-sm font-medium">
              {searchTerm ? 'No history item matches your query' : 'Your translation logs will appear here'}
            </p>
            {!searchTerm && <p className="text-xs text-slate-400 mt-1">Translate a text to record your first history entry</p>}
          </div>
        )}
      </div>
    </div>
  );
}
