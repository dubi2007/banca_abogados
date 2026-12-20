'use client';

import {
  FileText,
  Folder,
  Inbox,
  Send,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import type { Language } from '../../../utils/i18n';
import { getFolderLabel } from './helpers';
import type { ImapFolder } from './types';

type Props = {
  lang: Language;
  folders: ImapFolder[];
  activeFolder: string;
  mobileReaderOpen: boolean;
  onSelectFolder: (folderPath: string) => void;
};

function getFolderIcon(folder: ImapFolder) {
  if (folder.specialUse === 'inbox') return <Inbox size={17} aria-hidden="true" />;
  if (folder.specialUse === 'sent') return <Send size={17} aria-hidden="true" />;
  if (folder.specialUse === 'drafts') return <FileText size={17} aria-hidden="true" />;
  if (folder.specialUse === 'junk') return <ShieldAlert size={17} aria-hidden="true" />;
  if (folder.specialUse === 'trash') return <Trash2 size={17} aria-hidden="true" />;
  return <Folder size={17} aria-hidden="true" />;
}

export default function WebmailSidebar({
  lang,
  folders,
  activeFolder,
  mobileReaderOpen,
  onSelectFolder,
}: Props) {
  const english = lang === 'en';

  return (
    <aside
      className={`min-w-0 border-b border-line bg-parchment/40 p-3 lg:min-h-0 lg:overflow-y-auto lg:border-r lg:border-b-0 ${
        mobileReaderOpen ? 'hidden lg:block' : ''
      }`}
    >
      <p className="px-1 pb-2 text-[10px] font-semibold tracking-[0.14em] text-ink-muted uppercase">
        {english ? 'Folders' : 'Carpetas'}
      </p>
      <nav aria-label={english ? 'Mail folders' : 'Carpetas de correo'}>
        <ul className="flex gap-2 overflow-x-auto pb-1 lg:block lg:space-y-1 lg:overflow-visible lg:pb-0">
          {folders.map((folder) => {
            const isActive = folder.path === activeFolder;
            return (
              <li key={folder.path} className="min-w-0 shrink-0 lg:shrink">
                <button
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onSelectFolder(folder.path)}
                  className={`flex min-h-11 w-40 max-w-[70vw] cursor-pointer items-center justify-between gap-3 rounded-md border px-3 text-left text-xs font-medium transition-colors lg:w-full lg:max-w-none ${
                    isActive
                      ? 'border-gold/60 bg-paper text-ink shadow-xs'
                      : 'border-transparent text-ink-muted hover:border-line hover:bg-paper hover:text-ink'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className={isActive ? 'shrink-0 text-gold-dark' : 'shrink-0 text-ink-muted'}>
                      {getFolderIcon(folder)}
                    </span>
                    <span className="truncate">{getFolderLabel(folder, english)}</span>
                  </span>
                  {(folder.unseen ?? 0) > 0 ? (
                    <span className="shrink-0 rounded-sm bg-gold-dark px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-white">
                      {folder.unseen}
                    </span>
                  ) : (folder.total ?? 0) > 0 ? (
                    <span className="shrink-0 text-[10px] tabular-nums text-ink-muted">
                      {folder.total}
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
