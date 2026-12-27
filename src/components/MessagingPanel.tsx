import React, { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  sendConversationMessage,
  subscribeConversationMessages,
  subscribeConversationsForUser,
} from '../lib/firestoreRepo';
import { formatLagosDate } from '../lib/formatters';
import { ChatMessage, ConversationThread } from '../types/marketplace';

export const MessagingPanel: React.FC<{ roleField: 'customerUid' | 'providerUid' }> = ({
  roleField,
}) => {
  const { firebaseUser, profile } = useAuth();
  const [threads, setThreads] = useState<ConversationThread[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!firebaseUser) return;
    const unsub = subscribeConversationsForUser(firebaseUser.uid, roleField, (rows) => {
      setThreads(rows);
      if (rows.length > 0 && !selectedId) {
        setSelectedId(rows[0].id);
      }
    });
    return () => unsub();
  }, [firebaseUser, roleField, selectedId]);

  useEffect(() => {
    if (!selectedId) {
      setMessages([]);
      return;
    }
    const unsub = subscribeConversationMessages(selectedId, setMessages);
    return () => unsub();
  }, [selectedId]);

  const activeThread = threads.find((t) => t.id === selectedId);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !activeThread || !draft.trim()) return;
    setSending(true);
    try {
      await sendConversationMessage({
        conversation: activeThread,
        senderUid: firebaseUser.uid,
        senderName: profile?.displayName || firebaseUser.displayName || 'User',
        body: draft,
      });
      setDraft('');
    } finally {
      setSending(false);
    }
  };

  if (threads.length === 0) {
    return (
      <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-10 text-center space-y-2">
        <h3 className="font-display text-lg font-bold text-white">No active conversations</h3>
        <p className="text-sm text-[#A8B8C9]">
          Conversations are created automatically when you message a provider or accept a quotation.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[480px]">
      <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#1B3A58] bg-[#0A1D32] divide-y divide-[#1B3A58]">
        {threads.map((t) => {
          const counterpart = roleField === 'customerUid' ? t.providerName : t.customerName;
          const active = t.id === selectedId;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelectedId(t.id)}
              className={`w-full text-left p-4 transition-colors cursor-pointer ${
                active ? 'bg-[#102B48]' : 'hover:bg-[#0D223A]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-sm text-white truncate">{counterpart}</span>
                <span className="text-xs text-[#A8B8C9] shrink-0">
                  {formatLagosDate(t.lastMessageAt)}
                </span>
              </div>
              <div className="text-xs text-[#00BFFF] truncate mt-0.5">{t.subject}</div>
              {t.lastMessageText && (
                <div className="text-xs text-[#A8B8C9] truncate mt-1">{t.lastMessageText}</div>
              )}
            </button>
          );
        })}
      </div>

      <div className="lg:col-span-8 flex flex-col justify-between">
        {activeThread ? (
          <>
            <div className="p-4 border-b border-[#1B3A58] bg-[#0A1D32]">
              <div className="font-display text-sm font-bold text-white">{activeThread.subject}</div>
              <div className="text-xs text-[#A8B8C9]">
                {activeThread.customerName} ↔ {activeThread.providerName}
              </div>
            </div>

            <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[360px]">
              {messages.length === 0 ? (
                <p className="text-xs text-[#A8B8C9] text-center py-8">
                  Send a message to start the conversation.
                </p>
              ) : (
                messages.map((m) => {
                  const mine = m.senderUid === firebaseUser?.uid;
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-xl px-4 py-2.5 text-sm ${
                          mine
                            ? 'bg-[#0878D1] text-white'
                            : 'bg-[#0A1D32] border border-[#1B3A58] text-[#EAF4FF]'
                        }`}
                      >
                        <div className="text-xs opacity-75 mb-0.5">{m.senderName}</div>
                        <p className="whitespace-pre-wrap break-words">{m.body}</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <form
              onSubmit={handleSend}
              className="p-4 border-t border-[#1B3A58] flex items-center gap-3"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Write a message..."
                maxLength={2500}
                className="flex-1 px-4 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white focus:border-[#00BFFF] focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                className="px-4 py-2.5 rounded-lg text-sm font-semibold text-[#061426] bg-[#00BFFF] hover:bg-[#19C8FF] disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Send
              </button>
            </form>
          </>
        ) : null}
      </div>
    </div>
  );
};
