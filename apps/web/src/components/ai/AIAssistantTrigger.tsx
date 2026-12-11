"use client";

import React from "react";
import { MessageCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCurrentUser } from "@/app/hooks/useAuth";
import { useAIAssistant } from "./AIAssistantContext";

export function AIAssistantTrigger() {
  const { isOpen, openAssistant } = useAIAssistant();
  const { data: currentUser } = useCurrentUser();
  const t = useTranslations("navigation");

  if (!currentUser) return null;

  return (
    <aside aria-label={t("aiAssistant")}>
      <button
        type="button"
        onClick={openAssistant}
        aria-label={t("aiAssistant")}
        aria-hidden={isOpen}
        tabIndex={isOpen ? -1 : 0}
        className={`fixed bottom-6 right-6 z-30 flex h-10 w-10 items-center justify-center rounded-full border border-primary/20 bg-primary/95 text-primary-foreground shadow-lg backdrop-blur-md transition-all duration-200 cursor-pointer hover:scale-105 hover:bg-primary hover:shadow-xl active:scale-95 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring ${
          isOpen
            ? "opacity-0 scale-75 pointer-events-none"
            : "opacity-100 scale-100 pointer-events-auto"
        }`}
        title={t("aiAssistant")}>
        <MessageCircle className="h-[18px] w-[18px]" />
      </button>
    </aside>
  );
}
