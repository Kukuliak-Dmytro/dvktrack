"use client";

import React, { useRef, useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Menu, SquarePen, X, Bot, Trash2, Loader2 } from "lucide-react";
import { format, isToday, isYesterday } from "date-fns";
import { uk, enUS } from "date-fns/locale";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useChatStore } from "@/stores/useChatStore";
import { AIChatMessage } from "./AIChatMessage";
import { AIChatInput } from "./AIChatInput";

interface AIChatSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ChatSessionSummary {
  id: string;
  title: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: { messages: number };
}

function formatChatDateTitle(iso: string, locale: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const isEn = locale === "en";
  const timeStr = format(date, "HH:mm");
  if (isToday(date)) {
    return `${isEn ? "Today" : "Сьогодні"}, ${timeStr}`;
  }
  if (isYesterday(date)) {
    return `${isEn ? "Yesterday" : "Вчора"}, ${timeStr}`;
  }
  return format(date, "d MMM, HH:mm", { locale: isEn ? enUS : uk });
}

export function AIChatSidebar({ isOpen, onClose }: AIChatSidebarProps) {
  const locale = useLocale();
  const t = useTranslations("ai");
  const queryClient = useQueryClient();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const chatId = useChatStore((s) => s.chatId);
  const messages = useChatStore((s) => s.messages);
  const isGenerating = useChatStore((s) => s.isGenerating);
  const isLoadingSession = useChatStore((s) => s.isLoadingSession);
  const sendMessage = useChatStore((s) => s.sendMessage);
  const loadSession = useChatStore((s) => s.loadSession);
  const stop = useChatStore((s) => s.stop);
  const resetChat = useChatStore((s) => s.resetChat);

  const { data: sessions = [], isLoading: isLoadingSessions } = useQuery<ChatSessionSummary[]>({
    queryKey: ["ai", "sessions"],
    queryFn: async () => {
      const res = await fetch("/api/ai/sessions");
      if (!res.ok) return [];
      const data = (await res.json()) as { sessions?: ChatSessionSummary[] };
      return data.sessions || [];
    },
    enabled: isOpen,
  });

  const deleteSessionMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const res = await fetch(`/api/ai/sessions/${sessionId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete chat");
      return sessionId;
    },
    onSuccess: (deletedId) => {
      queryClient.invalidateQueries({ queryKey: ["ai", "sessions"] });
      if (chatId === deletedId) {
        resetChat();
      }
    },
  });

  // Auto-scroll to bottom on new or updated message
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  // Handle ESC key to close drawer first, then sidebar
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        if (isHistoryOpen) {
          setIsHistoryOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isHistoryOpen, onClose]);

  const handleSend = (textToSend: string) => {
    return sendMessage(textToSend, {
      onFinish: () => {
        queryClient.invalidateQueries({ queryKey: ["ai", "sessions"] });
        queryClient.invalidateQueries({ queryKey: ["foodLog"] });
        queryClient.invalidateQueries({ queryKey: ["foodLogSummary"] });
        queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      },
    });
  };

  const handleNewChat = () => {
    resetChat();
    setIsHistoryOpen(false);
  };

  const handleSelectSession = (sessionId: string) => {
    setIsHistoryOpen(false);
    if (sessionId !== chatId) {
      loadSession(sessionId);
    }
  };

  const hasMessages = messages.length > 0;

  return (
    <aside
      inert={!isOpen}
      aria-hidden={!isOpen}
      aria-label="AI Food Assistant"
      className={`fixed inset-0 z-50 w-full h-[100dvh] bg-background overflow-hidden transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none lg:relative lg:inset-auto lg:z-20 lg:h-full lg:shrink-0 lg:translate-y-0 lg:transition-[width] lg:duration-300 lg:ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isOpen
          ? "translate-y-0 pointer-events-auto lg:w-[400px] xl:w-[440px] lg:border-l lg:border-border"
          : "translate-y-full pointer-events-none lg:w-0 lg:border-l-0"
      }`}>
      <div
        className={`relative flex flex-col h-full w-full lg:w-[400px] xl:w-[440px] lg:transition-transform lg:duration-300 lg:ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          isOpen ? "lg:translate-x-0" : "lg:translate-x-full"
        }`}>
      {/* Minimal Header */}
      <header className="shrink-0 flex items-center justify-between border-b border-border/70 px-3 h-12">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsHistoryOpen((prev) => !prev)}
          title={t("chatHistory")}
          aria-label={t("chatHistory")}
          aria-expanded={isHistoryOpen}
          className="h-8 w-8 rounded-[10px] text-muted-foreground hover:text-foreground">
          <Menu className="h-4 w-4" />
        </Button>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleNewChat}
            title={t("newChat")}
            aria-label={t("newChat")}
            className="h-8 w-8 rounded-[10px] text-muted-foreground hover:text-foreground">
            <SquarePen className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            title={t("close")}
            aria-label={t("close")}
            className="h-8 w-8 rounded-[10px] text-muted-foreground hover:text-foreground">
            <X className="h-4 w-4" />
          </Button>
        </div>
      </header>

      {/* Slide-over Chat List Sidebar */}
      <div
        inert={!isHistoryOpen}
        aria-hidden={!isHistoryOpen}
        role="dialog"
        aria-label={t("chats")}
        className={`absolute inset-x-0 top-12 bottom-0 z-20 flex overflow-hidden ${
          isHistoryOpen ? "pointer-events-auto" : "pointer-events-none"
        }`}>
        <button
          type="button"
          aria-label={t("closeChats")}
          onClick={() => setIsHistoryOpen(false)}
          className={`absolute inset-0 bg-black/30 transition-opacity duration-200 motion-reduce:transition-none cursor-default ${
            isHistoryOpen ? "opacity-100" : "opacity-0"
          }`}
        />

        <div
          className={`relative z-10 w-[260px] max-w-[80%] h-full bg-background border-r border-border/80 shadow-lg flex flex-col transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
            isHistoryOpen ? "translate-x-0" : "-translate-x-full"
          }`}>
          <div className="flex items-center justify-between px-3 py-2.5 border-b border-border/60">
            <span className="text-xs font-semibold text-muted-foreground">
              {t("chats")}
            </span>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsHistoryOpen(false)}
              aria-label={t("closeChats")}
              className="h-7 w-7 rounded-[8px] text-muted-foreground hover:text-foreground">
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-1.5 flex flex-col gap-0.5">
            {isLoadingSessions ? (
              <div className="flex items-center justify-center py-8 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
              </div>
            ) : sessions.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-8 px-3">
                {t("noChats")}
              </p>
            ) : (
              sessions.map((session) => {
                const isActive = session.id === chatId;
                return (
                  <div
                    key={session.id}
                    className={`group flex items-center gap-1 rounded-[10px] border transition-colors ${
                      isActive
                        ? "bg-primary/15 border-primary/40 text-foreground"
                        : "border-transparent text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                    }`}>
                    <button
                      type="button"
                      onClick={() => handleSelectSession(session.id)}
                      className="flex-1 min-w-0 h-8 px-2 text-left text-sm truncate tabular-nums cursor-pointer">
                      <span className={isActive ? "font-medium text-foreground" : ""}>
                        {formatChatDateTitle(session.createdAt, locale)}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteSessionMutation.mutate(session.id);
                      }}
                      disabled={deleteSessionMutation.isPending}
                      aria-label={t("deleteChat")}
                      className="mr-1 inline-flex items-center justify-center h-6 w-6 rounded-[7px] text-muted-foreground hover:text-destructive hover:bg-destructive-container opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer shrink-0">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Messages Body */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 space-y-4 text-sm">
        {isLoadingSession ? (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        ) : !hasMessages ? (
          <div className="flex h-full flex-col items-center justify-center text-center px-4 space-y-3 text-muted-foreground my-auto">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Bot className="h-6 w-6" />
            </div>
            <h3 className="font-semibold text-foreground">{t("emptyTitle")}</h3>
          </div>
        ) : (
          messages.map((message) => (
            <AIChatMessage
              key={message.metadata?.clientId || message.id}
              message={message}
            />
          ))
        )}

        {isGenerating && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground italic">
            <span className="flex gap-1 items-center">
              <span className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce [animation-delay:-0.3s]" />
              <span className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce [animation-delay:-0.15s]" />
              <span className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce" />
            </span>
            <span>{t("thinking")}</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Modular Chat Input */}
      <AIChatInput
        onSend={handleSend}
        isGenerating={isGenerating}
        onStop={stop}
      />
      </div>
    </aside>
  );
}
