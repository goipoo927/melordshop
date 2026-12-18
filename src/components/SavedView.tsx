import React from 'react';
import { Trash2, ArrowUpRight, ArrowLeft } from 'lucide-react';
import type { SavedCreation } from '../utils/creationsStore';
import type { ToolId, VariantId } from '../utils/toolsCatalog';
import { getTranslations, type AppLanguage } from '../utils/i18n';

interface SavedViewProps {
  variant: VariantId;
  lang?: AppLanguage;
  creations: SavedCreation[];
  cloudSynced?: boolean;
  onDelete: (id: string) => void;
  onOpenTool: (toolId: ToolId) => void;
  onBack: () => void;
}

export const SavedView: React.FC<SavedViewProps> = ({
  variant,
  lang = 'en',
  creations,
  cloudSynced = false,
  onDelete,
  onOpenTool,
  onBack,
}) => {
  const isDark = variant === 'midnight';
  const tr = getTranslations(lang);

  return (
    <section aria-label={tr.savedTitle} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className={`text-2xl sm:text-3xl font-display font-bold tracking-tight ${isDark ? 'text-white' : 'text-stone-900'}`}>
            {tr.savedTitle}
          </h1>
          <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
            {cloudSynced
              ? 'Fortunes, lyrics, case files, and hybrid specimens synced to your account.'
              : 'Fortunes, lyrics, case files, and hybrid specimens stored in your browser.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
            isDark
              ? 'bg-slate-900 border-slate-800 text-slate-200 hover:border-slate-700'
              : 'bg-white border-stone-200 text-stone-800 hover:border-stone-300'
          }`}
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          {tr.backToDirectory}
        </button>
      </div>

      {creations.length === 0 ? (
        <div
          className={`rounded-2xl border p-12 text-center space-y-3 ${
            isDark ? 'bg-[#0D0D12] border-slate-800' : 'bg-white border-stone-200'
          }`}
        >
          <p className={`text-base font-medium ${isDark ? 'text-slate-200' : 'text-stone-800'}`}>
            {tr.savedEmpty}
          </p>
          <p className={`text-xs max-w-md mx-auto ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
            Run any AI generator—like Fortune Cookie Oracle, Lyrics Studio, or Impossible Animals—and click Save to collect your favorites here.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {creations.map((item) => (
            <article
              key={item.id}
              className={`rounded-xl border p-5 flex flex-col justify-between gap-4 ${
                isDark ? 'bg-[#0D0D12] border-slate-800' : 'bg-white border-stone-200'
              }`}
            >
              <div className="space-y-2">
                <div className={`text-xs flex items-center gap-2 ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
                  <span>{item.toolTitle}</span>
                  <span aria-hidden="true">·</span>
                  <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                </div>
                <h2 className={`text-base font-semibold ${isDark ? 'text-white' : 'text-stone-900'}`}>
                  {item.title}
                </h2>
                <p className={`text-xs leading-relaxed line-clamp-4 ${isDark ? 'text-slate-300' : 'text-stone-600'}`}>
                  {item.summary}
                </p>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-800/15 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => onOpenTool(item.toolId)}
                  className={`inline-flex items-center gap-1 text-xs font-medium cursor-pointer ${
                    isDark ? 'text-orange-400 hover:text-orange-300' : 'text-orange-600 hover:text-orange-700'
                  }`}
                >
                  {tr.openTool}
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(item.id)}
                  aria-label={`Delete '${item.title}'`}
                  className={`inline-flex items-center gap-1 text-xs font-medium cursor-pointer ${
                    isDark ? 'text-slate-400 hover:text-red-400' : 'text-stone-500 hover:text-red-600'
                  }`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {tr.delete}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};
