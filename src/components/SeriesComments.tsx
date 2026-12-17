import React, { useEffect, useState } from 'react';
import { LogIn, MessageCircle, Send, Trash2 } from 'lucide-react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { useApp } from '../context/AppContext';
import { db, handleFirestoreError, OperationType, sanitizeId } from '../lib/firebase';
import type { SeriesComment } from '../types/donghua';

interface SeriesCommentsProps {
  seriesSlug: string;
  episodeNumber?: string;
}

export function SeriesComments({ seriesSlug, episodeNumber }: SeriesCommentsProps) {
  const { user, signInWithGoogle, signingIn, showToast } = useApp();
  const [comments, setComments] = useState<SeriesComment[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const safeSlug = sanitizeId(seriesSlug);

  useEffect(() => {
    const path = 'seriesComments';
    const q = query(collection(db, path), where('visibility', '==', 'public'), limit(100));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: SeriesComment[] = snap.docs
          .map((d) => {
            const data = d.data();
            const createdAt =
              data.createdAt && typeof (data.createdAt as Timestamp).toMillis === 'function'
                ? (data.createdAt as Timestamp).toMillis()
                : Date.now();
            return {
              id: d.id,
              authorId: data.authorId,
              authorName: data.authorName,
              authorAvatar: data.authorAvatar,
              seriesSlug: data.seriesSlug,
              episodeNumber: data.episodeNumber,
              text: data.text,
              visibility: 'public' as const,
              createdAt,
            };
          })
          .filter((c) => sanitizeId(c.seriesSlug) === safeSlug)
          .sort((a, b) => b.createdAt - a.createdAt);
        setComments(list);
      },
      (err) => {
        console.warn('Series comments listener warning:', err);
      },
    );
    return unsub;
  }, [safeSlug]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !user.emailVerified) {
      showToast('Masuk dengan Google terlebih dahulu untuk berkomentar');
      return;
    }
    const clean = text.trim().slice(0, 800);
    if (!clean || sending) return;
    setSending(true);
    const path = 'seriesComments';
    try {
      await addDoc(collection(db, path), {
        authorId: sanitizeId(user.uid),
        authorName: (user.displayName || 'Penjelajah').slice(0, 80),
        ...(user.photoURL ? { authorAvatar: user.photoURL.slice(0, 500) } : {}),
        seriesSlug: safeSlug,
        ...(episodeNumber ? { episodeNumber: episodeNumber.slice(0, 40) } : {}),
        text: clean,
        visibility: 'public',
        createdAt: serverTimestamp(),
      });
      setText('');
      showToast('Komentar terkirim');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'seriesComments', id));
      showToast('Komentar dihapus');
    } catch (err) {
      console.warn('Delete comment error:', err);
    }
  };

  return (
    <section className="rounded-2xl bg-[#161022] border border-white/[0.08] p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-base font-display font-bold text-white flex items-center gap-2">
          <MessageCircle className="w-4 h-4 text-purple-400" />
          Komentar Penggemar ({comments.length})
        </h3>
      </div>

      {user ? (
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={800}
            placeholder={
              episodeNumber
                ? `Tulis pendapat tentang Episode ${episodeNumber}...`
                : 'Tulis ulasan atau komentar tentang donghua ini...'
            }
            className="flex-1 h-11 px-4 rounded-xl bg-[#1F1730] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-purple-500"
          />
          <button
            type="submit"
            disabled={!text.trim() || sending}
            className="h-11 px-4 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
            Kirim
          </button>
        </form>
      ) : (
        <div className="rounded-xl bg-[#1D152C] border border-white/[0.06] p-3.5 flex items-center justify-between gap-3">
          <p className="text-xs text-slate-300">Masuk dengan Google untuk menulis komentar atau ulasan.</p>
          <button
            onClick={signInWithGoogle}
            disabled={signingIn}
            className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <LogIn className="w-3.5 h-3.5" />
            Masuk
          </button>
        </div>
      )}

      {comments.length === 0 ? (
        <p className="text-xs text-slate-400 py-2">Belum ada komentar. Jadilah yang pertama berkomentar.</p>
      ) : (
        <div className="space-y-3 pt-1">
          {comments.map((c) => {
            const isOwn = user?.uid === c.authorId;
            return (
              <div
                key={c.id}
                className="flex items-start gap-3 p-3 rounded-xl bg-[#1C152B] border border-white/[0.05]"
              >
                {c.authorAvatar ? (
                  <img
                    src={c.authorAvatar}
                    alt={c.authorName}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-purple-600/30 text-purple-200 text-xs font-bold flex items-center justify-center shrink-0">
                    {c.authorName.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-semibold text-purple-300 truncate">{c.authorName}</span>
                      {c.episodeNumber && (
                        <span className="text-[11px] text-amber-300 font-mono-num">Ep {c.episodeNumber}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] text-slate-500 font-mono-num">
                        {new Date(c.createdAt).toLocaleDateString('id-ID')}
                      </span>
                      {isOwn && (
                        <button
                          onClick={() => handleDelete(c.id)}
                          aria-label="Hapus komentar"
                          className="text-slate-500 hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-slate-200 mt-1 leading-relaxed break-words">{c.text}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
