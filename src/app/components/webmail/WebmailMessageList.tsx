'use client';

import { Loader2, MailOpen, Search, Star } from 'lucide-react';
import type { Language } from '../../../utils/i18n';
import { extractSenderName, formatDate } from './helpers';
import type { FilterTab, ImapMessageSummary } from './types';

type Props = {
  lang: Language;
  messages: ImapMessageSummary[];
  selectedUid: number | null;
  loadingMailbox: boolean;
  searchQuery: string;
  filterTab: FilterTab;
  onSearchChange: (q: string) => void;
  onFilterTabChange: (tab: FilterTab) => void;
  onSelectMessage: (msg: ImapMessageSummary) => void;
  onToggleFlagged: (uid: number, flagged: boolean, e: React.MouseEvent) => void;
};

export default function WebmailMessageList({
  lang,
  messages,
  selectedUid,
  loadingMailbox,
  searchQuery,
  filterTab,
  onSearchChange,
  onFilterTabChange,
  onSelectMessage,
  onToggleFlagged,
}: Props) {
  const english = lang === 'en';

  const tabLabels: Record<FilterTab, string> = {
    all: english ? 'All' : 'Todos',
    unread: english ? 'Unread' : 'No leídos',
    starred: english ? 'Starred' : 'Destacados',
  };

  return (
    <div
      className={`min-w-0 flex-col border-b border-line lg:min-h-0 lg:border-r lg:border-b-0 ${
        selectedUid !== null ? 'hidden lg:flex' : 'flex'
      }`}
    >
      <div className="shrink-0 space-y-3 border-b border-line p-3 sm:p-4">
        <div className="relative">
          <Search
            size={16}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted"
          />
          <label htmlFor="webmail-message-search" className="sr-only">
            {english ? 'Search messages' : 'Buscar correos'}
          </label>
          <input
            id="webmail-message-search"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={
              english ? 'Search by sender or subject…' : 'Buscar por remitente o asunto…'
            }
            className="min-h-11 w-full rounded-md border border-line bg-parchment/40 py-2.5 pr-3 pl-10 text-sm text-ink placeholder:text-ink-muted focus:border-gold-dark focus:bg-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-dark"
          />
        </div>
        <div
          role="group"
          aria-label={english ? 'Filter messages' : 'Filtrar correos'}
          className="flex flex-wrap items-center gap-1.5 text-xs"
        >
          {(['all', 'unread', 'starred'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              aria-pressed={filterTab === tab}
              onClick={() => onFilterTabChange(tab)}
              className={`min-h-10 cursor-pointer rounded-md border px-3 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-dark ${
                filterTab === tab
                  ? 'border-ink bg-ink text-white'
                  : 'border-line bg-paper text-ink-muted hover:border-gold-dark hover:text-ink'
              }`}
            >
              {tabLabels[tab]}
            </button>
          ))}
        </div>
      </div>

      {loadingMailbox ? (
        <div role="status" aria-live="polite" aria-atomic="true" className="flex flex-1 items-center justify-center p-8 text-sm text-ink-muted">
          <Loader2 aria-hidden="true" size={18} className="mr-2 motion-safe:animate-spin text-gold-dark" />
          <span>{english ? 'Synchronizing messages…' : 'Sincronizando mensajes…'}</span>
        </div>
      ) : messages.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-sm text-ink-muted">
          <MailOpen aria-hidden="true" size={28} strokeWidth={1.3} className="mb-3 text-gold-dark/70" />
          <p className="font-serif text-base text-ink">
            {english ? 'No messages here' : 'No hay mensajes'}
          </p>
          <p className="mt-1 max-w-xs text-xs leading-relaxed">
            {english ? 'Try another folder or filter.' : 'Pruebe otra carpeta o filtro.'}
          </p>
        </div>
      ) : (
        <ul className="min-h-0 max-h-[38rem] flex-1 divide-y divide-line overflow-y-auto lg:max-h-none">
          {messages.map((msg) => {
            const sender = extractSenderName(msg.from);
            const isSelected = selectedUid === msg.uid;
            return (
              <li key={msg.uid}>
                <div className="relative">
                  <button
                    type="button"
                    aria-current={isSelected ? 'true' : undefined}
                    onClick={() => onSelectMessage(msg)}
                    className={`min-h-20 w-full cursor-pointer border-l-2 px-4 py-3.5 pr-14 text-left transition-colors focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-gold-dark ${
                      isSelected
                        ? 'border-l-gold-dark bg-parchment'
                        : msg.seen
                          ? 'border-l-transparent bg-paper hover:bg-parchment/50'
                          : 'border-l-gold bg-gold/8 hover:bg-gold/14'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span
                        className={`flex items-center gap-1.5 truncate text-xs ${
                          msg.seen ? 'font-normal text-ink-muted' : 'font-semibold text-ink'
                        }`}
                      >
                        {!msg.seen && (
                          <>
                            <span aria-hidden="true" className="inline-block size-2 shrink-0 rounded-full bg-gold-dark" />
                            <span className="sr-only">{english ? 'Unread' : 'No leído'}</span>
                          </>
                        )}
                        <span className="truncate">{sender.name}</span>
                      </span>
                      <time className="shrink-0 pr-7 text-[11px] text-ink-muted">
                        {formatDate(msg.date, lang)}
                      </time>
                    </div>
                    <p
                      className={`mt-1 line-clamp-2 [overflow-wrap:anywhere] text-sm leading-snug ${
                        msg.seen ? 'font-normal text-ink' : 'font-semibold text-ink'
                      }`}
                    >
                      {msg.subject}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => onToggleFlagged(msg.uid, !msg.flagged, e)}
                    aria-pressed={msg.flagged}
                    aria-label={msg.flagged
                      ? (english ? 'Remove star from message' : 'Quitar destacado del correo')
                      : (english ? 'Star message' : 'Destacar correo')}
                    className={`absolute top-1 right-1 z-10 grid size-11 cursor-pointer place-items-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-gold-dark ${
                      msg.flagged
                        ? 'text-gold-dark'
                        : 'text-ink-muted/60 hover:text-gold-dark'
                    }`}
                  >
                    <Star aria-hidden="true" size={14} fill={msg.flagged ? 'currentColor' : 'none'} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
