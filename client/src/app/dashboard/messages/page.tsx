'use client';

import React, { useEffect, useState } from 'react';
import {
  Ban,
  Flag,
  Lock,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/components/ui/Toast';
import { DEMO_PROFILES } from '@/lib/demo-data';
import { apiRequest } from '@/lib/api';
import { ChatMessage, ConversationItem } from '@/types';

const DEMO_CONVERSATIONS: ConversationItem[] = [
  {
    id: 'demo-conv-1',
    otherUser: {
      id: DEMO_PROFILES[1].userId,
      fullName: DEMO_PROFILES[1].fullName,
      profileCode: DEMO_PROFILES[1].profileCode,
      city: DEMO_PROFILES[1].city,
      country: DEMO_PROFILES[1].country,
      photoUrl: DEMO_PROFILES[1].photos[0]?.url || null,
      isVerified: false,
      lastActiveAt: new Date().toISOString(),
    },
    lastMessage: {
      content: 'Thank you for accepting my interest! How is your week going?',
      createdAt: new Date().toISOString(),
      senderId: DEMO_PROFILES[1].userId,
    },
    unreadCount: 1,
    canSendMessage: true,
    lockReason: null,
  },
];

const DEMO_MESSAGES: ChatMessage[] = [
  {
    id: 'm1',
    conversationId: 'demo-conv-1',
    senderId: DEMO_PROFILES[1].userId,
    receiverId: 'me',
    content: 'Thank you for accepting my interest! How is your week going?',
    createdAt: new Date(Date.now() - 3600_000).toISOString(),
  },
];

export default function MessagesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [conversations, setConversations] = useState<ConversationItem[]>(
    DEMO_CONVERSATIONS
  );
  const [selectedId, setSelectedId] = useState<string>(DEMO_CONVERSATIONS[0].id);
  const [messages, setMessages] = useState<ChatMessage[]>(DEMO_MESSAGES);
  const [draft, setDraft] = useState('');

  useEffect(() => {
    if (!user) return;
    apiRequest<{ success: boolean; data: ConversationItem[] }>(
      '/messages/conversations'
    )
      .then((res) => {
        if (res.data.length) {
          setConversations(res.data);
          setSelectedId(res.data[0].id);
        }
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!user || !selectedId || selectedId.startsWith('demo-')) return;
    apiRequest<{ success: boolean; data: ChatMessage[] }>(
      `/messages/conversations/${selectedId}`
    )
      .then((res) => setMessages(res.data))
      .catch(() => {});
  }, [user, selectedId]);

  const activeConv =
    conversations.find((c) => c.id === selectedId) ?? conversations[0];

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || !activeConv) return;

    if (!activeConv.canSendMessage) {
      toast({
        variant: 'error',
        title: 'Messaging Restricted',
        description:
          activeConv.lockReason ||
          'Upgrade your membership or wait for mutual acceptance.',
      });
      return;
    }

    const content = draft.trim();
    setDraft('');

    const optimistic: ChatMessage = {
      id: `local-${Date.now()}`,
      conversationId: activeConv.id,
      senderId: user?.id || 'me',
      receiverId: activeConv.otherUser.id,
      content,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);

    if (user && !activeConv.id.startsWith('demo-')) {
      try {
        await apiRequest('/messages', {
          method: 'POST',
          body: JSON.stringify({
            receiverId: activeConv.otherUser.id,
            content,
          }),
        });
      } catch (err) {
        toast({
          variant: 'error',
          title: 'Message failed',
          description: err instanceof Error ? err.message : 'Unable to send',
        });
      }
    }
  };

  const handleSafetyAction = async (type: 'block' | 'report') => {
    if (!activeConv) return;
    if (user && !activeConv.id.startsWith('demo-')) {
      if (type === 'block') {
        await apiRequest('/safety/block', {
          method: 'POST',
          body: JSON.stringify({ targetUserId: activeConv.otherUser.id }),
        }).catch(() => {});
      } else {
        await apiRequest('/safety/report', {
          method: 'POST',
          body: JSON.stringify({
            reportedUserId: activeConv.otherUser.id,
            reason: 'Inappropriate message',
          }),
        }).catch(() => {});
      }
    }
    toast({
      variant: 'info',
      title: type === 'block' ? 'Member Blocked' : 'Conversation Reported',
      description:
        type === 'block'
          ? 'This member can no longer send you messages.'
          : 'Our moderation team will review this report.',
    });
  };

  return (
    <DashboardShell
      title="Private Messages"
      subtitle="Respectful one-to-one conversations governed by mutual interest and membership permissions."
    >
      <div className="grid min-h-[540px] overflow-hidden rounded-3xl border border-border-soft bg-white shadow-card md:grid-cols-12">
        {/* Conversation List */}
        <aside className="border-b border-border-soft md:col-span-4 md:border-b-0 md:border-r">
          <div className="border-b border-border-soft px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted">
            Conversations ({conversations.length})
          </div>
          <div className="divide-y divide-border-soft/60">
            {conversations.map((conv) => (
              <button
                key={conv.id}
                type="button"
                onClick={() => setSelectedId(conv.id)}
                className={`flex w-full items-center gap-3 p-4 text-left transition cursor-pointer ${
                  conv.id === selectedId
                    ? 'bg-rose-soft/50'
                    : 'hover:bg-warm-white'
                }`}
              >
                <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full bg-rose-soft">
                  {conv.otherUser.photoUrl && (
                    <img
                      src={conv.otherUser.photoUrl}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-charcoal">
                      {conv.otherUser.fullName}
                    </p>
                    {conv.unreadCount > 0 && (
                      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-burgundy px-1.5 text-[10px] font-bold text-white">
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs text-muted">
                    {conv.lastMessage?.content || 'Start your conversation'}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </aside>

        {/* Active Chat Thread */}
        <section className="flex flex-col md:col-span-8">
          {activeConv ? (
            <>
              <div className="flex items-center justify-between border-b border-border-soft px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h2 className="font-heading text-lg font-semibold text-charcoal">
                        {activeConv.otherUser.fullName}
                      </h2>
                      {activeConv.otherUser.isVerified && (
                        <ShieldCheck className="h-4 w-4 text-champagne" />
                      )}
                    </div>
                    <p className="text-[11px] text-muted">
                      {activeConv.otherUser.profileCode} •{' '}
                      {activeConv.otherUser.city}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSafetyAction('report')}
                    className="rounded-xl p-2 text-xs text-muted hover:bg-rose-soft/50 hover:text-burgundy cursor-pointer"
                    title="Report conversation"
                  >
                    <Flag className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSafetyAction('block')}
                    className="rounded-xl p-2 text-xs text-muted hover:bg-red-50 hover:text-red-600 cursor-pointer"
                    title="Block member"
                  >
                    <Ban className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto bg-warm-white/40 p-5">
                {messages.map((msg) => {
                  const isMine =
                    msg.senderId === (user?.id || 'me');
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${
                        isMine ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      <div
                        className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-xs ${
                          isMine
                            ? 'bg-burgundy text-white'
                            : 'border border-border-soft bg-white text-charcoal'
                        }`}
                      >
                        <p>{msg.content}</p>
                        <p
                          className={`mt-1 text-[10px] ${
                            isMine ? 'text-white/70' : 'text-muted'
                          }`}
                        >
                          {new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {!activeConv.canSendMessage ? (
                <div className="flex items-center gap-2 border-t border-border-soft bg-champagne-soft/50 px-5 py-3 text-xs text-[#7A5B1C]">
                  <Lock className="h-4 w-4 shrink-0" />
                  <span>{activeConv.lockReason}</span>
                </div>
              ) : (
                <form
                  onSubmit={handleSend}
                  className="flex items-center gap-2.5 border-t border-border-soft bg-white p-4"
                >
                  <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Write a respectful message..."
                    className="flex-1 rounded-xl border border-border-soft bg-warm-white/50 px-4 py-2.5 text-sm focus:border-burgundy focus:outline-none"
                  />
                  <Button type="submit" size="md">
                    <Send className="h-4 w-4" />
                    Send
                  </Button>
                </form>
              )}
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center p-8 text-sm text-muted">
              Select a conversation to view messages.
            </div>
          )}
        </section>
      </div>
    </DashboardShell>
  );
}
