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
      <div className="shrink-0 space-y-2 border-b border-line p-3">
        <div className="relative">
          <Search
            size={15}
            aria-hidden="true"
            className="pointer-events-none absolute top-2.5 left-3 text-ink-muted"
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
            className="w-full border border-line bg-parchment/50 py-1.5 pr-3 pl-9 text-xs text-ink placeholder:text-ink-muted focus:border-gold-dark focus:bg-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-dark"
          />
        </div>
        <div className="flex items-center gap-1 text-[11px]">
          {(['all', 'unread', 'starred'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              aria-pressed={filterTab === tab}
              onClick={() => onFilterTabChange(tab)}
              className={`cursor-pointer px-2.5 py-1 font-medium transition-colors ${
                filterTab === tab
                  ? 'bg-ink text-white'
                  : 'bg-parchment/70 text-ink-muted hover:text-ink'
              }`}
            >
              {tabLabels[tab]}
            </button>
          ))}
        </div>
      </div>

      {loadingMailbox ? (
        <div role="status" aria-live="polite" aria-atomic="true" className="flex flex-1 items-center justify-center p-10 text-xs text-ink-muted">
          <Loader2 aria-hidden="true" size={18} className="mr-2 motion-safe:animate-spin text-gold-dark" />
          <span>{english ? 'Synchronizing messages…' : 'Sincronizando mensajes…'}</span>
        </div>
      ) : messages.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center p-10 text-center text-xs text-ink-muted">
          <MailOpen size={28} strokeWidth={1.3} className="mb-2 text-ink-muted/60" />
          <p>{english ? 'No messages match this view.' : 'No hay mensajes en esta vista.'}</p>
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
                    className={`w-full cursor-pointer p-3.5 pr-12 text-left transition-colors ${
                    isSelected
                      ? 'bg-parchment'
                      : msg.seen
                        ? 'bg-paper hover:bg-parchment/50'
                        : 'bg-gold/8 hover:bg-gold/14'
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
                      className={`mt-1 line-clamp-2 text-xs leading-snug ${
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
                    className={`absolute top-2 right-2 z-10 grid size-8 cursor-pointer place-items-center ${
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
