import React, { useEffect, useRef, useState } from 'react';
import { LogIn, MessageSquare, Send, Trash2, X } from 'lucide-react';
import { deleteDoc, doc } from 'firebase/firestore';
import { useApp } from '../context/AppContext';
import { db } from '../lib/firebase';

export function GlobalChatDrawer() {
  const {
    isChatOpen,
    setIsChatOpen,
    globalChat,
    sendGlobalMessage,
    user,
    signInWithGoogle,
    signingIn,
    navigate,
  } = useApp();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isChatOpen) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isChatOpen, globalChat.length]);

  if (!isChatOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      await sendGlobalMessage(text);
      setText('');
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'globalChat', id));
    } catch (err) {
      console.warn('Delete message failed:', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/70 backdrop-blur-sm p-0 md:p-4">
      <div className="w-full md:max-w-lg h-[82vh] md:h-[620px] rounded-t-3xl md:rounded-2xl bg-[#161022] border border-white/10 flex flex-col overflow-hidden shadow-2xl">
        <div className="md:hidden w-10 h-1.5 bg-white/20 rounded-full mx-auto mt-2.5 mb-1 shrink-0" />
        <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-purple-600/20 text-purple-400 flex items-center justify-center">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-display font-bold text-white leading-tight">Chat Global</h2>
              <p className="text-xs text-slate-400">Diskusi komunitas pecinta donghua</p>
            </div>
          </div>
          <button
            onClick={() => setIsChatOpen(false)}
            aria-label="Tutup chat global"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
          {globalChat.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6 text-slate-400">
              <MessageSquare className="w-9 h-9 text-purple-400/50 mb-2" />
              <p className="text-sm font-medium text-slate-200">Belum ada obrolan terbaru</p>
              <p className="text-xs text-slate-400 mt-1">
                Jadilah yang pertama menyapa atau membahas episode donghua favoritmu.
              </p>
            </div>
          ) : (
            globalChat.map((msg) => {
              const isOwn = user?.uid === msg.authorId;
              const timeStr = new Date(msg.createdAt).toLocaleTimeString('id-ID', {
                hour: '2-digit',
                minute: '2-digit',
              });
              return (
                <div key={msg.id} className="flex items-start gap-2.5 group">
                  {msg.authorAvatar ? (
                    <img
                      src={msg.authorAvatar}
                      alt={msg.authorName}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded-full object-cover shrink-0 mt-0.5 border border-white/10"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-purple-600/30 text-purple-200 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {msg.authorName.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="flex-1 min-w-0 rounded-2xl rounded-tl-sm bg-[#201830] border border-white/[0.06] px-3.5 py-2.5">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-semibold text-purple-300 truncate">
                        {msg.authorName}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] text-slate-500 font-mono-num">{timeStr}</span>
                        {isOwn && (
                          <button
                            onClick={() => handleDelete(msg.id)}
                            aria-label="Hapus pesan"
                            className="text-slate-500 hover:text-red-400 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-sm text-slate-100 leading-relaxed break-words">{msg.text}</p>
                    {msg.seriesSlug && msg.seriesTitle && (
                      <button
                        onClick={() => {
                          setIsChatOpen(false);
                          navigate({ page: 'detail', slug: msg.seriesSlug! });
                        }}
                        className="mt-1.5 text-xs text-amber-400 hover:underline cursor-pointer"
                      >
                        Lihat: {msg.seriesTitle}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </div>

        <div className="p-3.5 border-t border-white/10 bg-[#120D1C] shrink-0">
          {user ? (
            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={500}
                placeholder="Tulis pesan untuk komunitas..."
                className="flex-1 h-11 px-4 rounded-xl bg-[#1E172C] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-purple-500"
              />
              <button
                type="submit"
                disabled={!text.trim() || sending}
                aria-label="Kirim pesan"
                className="h-11 px-4 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-sm font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
                Kirim
              </button>
            </form>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-slate-400">Masuk dengan Google untuk ikut mengobrol.</p>
              <button
                onClick={signInWithGoogle}
                disabled={signingIn}
                className="h-10 px-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                Masuk
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
