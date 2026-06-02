import React from 'react';
import { Cpu, Volume2, ShieldCheck, Sparkles } from 'lucide-react';

export default function FeatureHighlights() {
  const features = [
    {
      icon: Cpu,
      title: 'Context-Aware Translation',
      description: 'Powered by advanced neural translation models to decipher complex phrasing, local idioms, and context-rich dialogues.'
    },
    {
      icon: Volume2,
      title: 'Natural Text-To-Speech',
      description: 'Accurate and expressive audio pronunciation playback in multiple language voices.'
    },
    {
      icon: Sparkles,
      title: 'Auto-Language Detection',
      description: "Don't know the origin? Simply type and let the model detect the source dialect automatically."
    },
    {
      icon: ShieldCheck,
      title: 'Secure & Persistent Logs',
      description: 'Encrypted server calls keeping credentials hidden, with full matching offline local persistence.'
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 w-full my-8">
      {features.map((feat, idx) => {
        const Icon = feat.icon;
        return (
          <div
            key={idx}
            className="element flex flex-col items-start p-6 bg-white dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700 hover:border-blue-500/30 dark:hover:border-blue-500/20 shadow-md hover:shadow-lg cursor-pointer"
          >
            <div className={`p-3 rounded-xl mb-4 bg-slate-50 dark:bg-slate-900 group-hover:scale-110 transition-transform`}>
              <Icon className="w-6 h-6 text-blue-500 dark:text-blue-400" />
            </div>
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 mb-2">{feat.title}</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{feat.description}</p>
          </div>
        );
      })}
    </div>
  );
}
