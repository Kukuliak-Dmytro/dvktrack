"use client";

import { useEffect, useState } from "react";
import {
  CalendarDays,
  Utensils,
  Apple,
  Target,
  Menu,
  X,
  User as UserIcon,
  LogOut,
  ChevronRight,
  Globe,
  Sun,
  Moon,
  Monitor,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useLocale, useTranslations } from "next-intl";
import { DvkLogo } from "@/components/ui/dvk-logo";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useDailyGoals } from "@/app/hooks/useGoals";
import { DailyGoalsModal } from "../dashboard/DailyGoalsModal";
import { useCurrentUser, useLogout } from "@/app/hooks/useAuth";
import { AuthModal } from "@/components/auth/AuthModal";

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isGoalsModalOpen, setIsGoalsModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const t = useTranslations("navigation");
  const tDash = useTranslations("dashboard");
  const tTheme = useTranslations("theme");
  const tAuth = useTranslations("auth");

  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();

  const { data: goals } = useDailyGoals();
  const { data: currentUser } = useCurrentUser();
  const logoutMutation = useLogout();

  const navLinks = [
    {
      href: "/",
      label: t("dashboard"),
      icon: CalendarDays,
      isActive: pathname === "/",
    },
    {
      href: "/recipes",
      label: t("recipes"),
      icon: Utensils,
      isActive: pathname.startsWith("/recipes"),
    },
    {
      href: "/ingredients",
      label: t("ingredients"),
      icon: Apple,
      isActive: pathname.startsWith("/ingredients"),
    },
  ];

  const userDisplayName =
    currentUser?.name || currentUser?.email.split("@")[0] || "";
  const userInitial = userDisplayName.trim().charAt(0).toUpperCase() || "U";

  const handleLanguageChange = (newLocale: "uk" | "en") => {
    if (newLocale === locale) return;
    router.replace(pathname, { locale: newLocale });
  };

  const themeOptions = [
    { value: "light", label: tTheme("light"), icon: Sun },
    { value: "dark", label: tTheme("dark"), icon: Moon },
    { value: "system", label: tTheme("system"), icon: Monitor },
  ] as const;

  return (
    <>
      <header className="shrink-0 z-40 w-full border-b border-border/80 bg-background/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* 1. Brand Logo */}
          <Link
            href="/"
            className="flex items-end gap-2 rounded-[10px] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <DvkLogo className="h-7 w-auto shrink-0" />
            <span className="text-lg font-bold tracking-tight text-foreground leading-none">
              Track
            </span>
          </Link>

          {/* 2. Desktop Primary Navigation (Authenticated users only) */}
          {currentUser && (
            <nav
              aria-label="Primary"
              className="hidden md:flex items-center gap-1 p-1 rounded-[14px] bg-secondary/70 border border-border/70"
            >
              {navLinks.map((link) => {
                const Icon = link.icon;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`flex items-center gap-2 px-3.5 h-8 rounded-[10px] text-xs font-semibold transition-all border ${
                      link.isActive
                        ? "bg-background text-primary border-border/80 shadow-sm"
                        : "border-transparent text-muted-foreground hover:text-foreground hover:bg-background/50"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{link.label}</span>
                  </Link>
                );
              })}
            </nav>
          )}

          {/* 3. Right Actions: Sign In (guest) + Unified Burger Menu */}
          <div className="flex items-center gap-2">
            {!currentUser && (
              <Button
                variant="default"
                size="sm"
                onClick={() => setIsAuthModalOpen(true)}
                className="h-9 px-3.5 gap-1.5 rounded-[12px] text-xs font-semibold bg-primary hover:bg-accent-active text-primary-foreground"
              >
                <UserIcon className="h-3.5 w-3.5" />
                <span>{tAuth("signIn")}</span>
              </Button>
            )}

            {/* Unified Menu (Desktop & Mobile) */}
            <Popover open={isMenuOpen} onOpenChange={setIsMenuOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label={t("menu")}
                  aria-expanded={isMenuOpen}
                  className="inline-flex items-center justify-center h-9 w-9 rounded-[12px] border border-border/80 bg-background text-foreground transition-all cursor-pointer hover:border-border-active hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {isMenuOpen ? (
                    <X className="h-4 w-4 text-foreground" />
                  ) : (
                    <Menu className="h-4 w-4 text-foreground" />
                  )}
                </button>
              </PopoverTrigger>

              <PopoverContent
                align="end"
                sideOffset={8}
                className="w-[calc(100vw-2rem)] sm:w-[320px] p-2 rounded-[16px] border border-border/80 bg-background shadow-lg"
              >
                <div className="flex flex-col gap-1">
                  {/* Account Summary */}
                  {currentUser && (
                    <div className="flex items-center gap-3 rounded-[12px] bg-secondary/60 px-3 py-2.5 mb-1">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-accent-container text-sm font-bold text-primary">
                        {userInitial}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-foreground truncate leading-snug">
                          {userDisplayName}
                        </p>
                        <p className="text-xs text-muted-foreground truncate leading-snug">
                          {currentUser.email}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Mobile Navigation Links (Authenticated users only) */}
                  {currentUser && (
                    <div className="md:hidden flex flex-col gap-1 pb-1">
                      {navLinks.map((link) => {
                        const Icon = link.icon;
                        return (
                          <Link
                            key={link.href}
                            href={link.href}
                            onClick={() => setIsMenuOpen(false)}
                            className={`flex items-center gap-3 px-3 h-10 rounded-[12px] text-sm font-medium transition-colors ${
                              link.isActive
                                ? "bg-accent-container text-primary font-semibold"
                                : "text-foreground hover:bg-secondary/70"
                            }`}
                          >
                            <Icon className="h-4 w-4 shrink-0" />
                            <span>{link.label}</span>
                          </Link>
                        );
                      })}
                      <div className="h-px bg-border/60 my-1 mx-1" />
                    </div>
                  )}

                  {/* Daily Goals Action */}
                  {currentUser && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setIsMenuOpen(false);
                          setIsGoalsModalOpen(true);
                        }}
                        className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-[12px] text-left transition-colors cursor-pointer hover:bg-secondary/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-accent-container text-primary">
                            <Target className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-foreground leading-snug">
                              {t("goals")}
                            </div>
                            <div className="text-xs text-muted-foreground tabular-nums truncate leading-snug">
                              {goals?.calories
                                ? t("dailyGoalsSubtitle", {
                                    calories: goals.calories,
                                    maintenance:
                                      goals.maintenanceCalories || 2850,
                                  })
                                : tDash("setupGoals")}
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                      </button>

                      <div className="h-px bg-border/60 my-1 mx-1" />
                    </>
                  )}

                  {/* Preferences: Language & Theme */}
                  <div className="px-1.5 py-1.5 space-y-3">
                    {/* Language Switcher */}
                    <div>
                      <div className="flex items-center gap-1.5 px-1 mb-1.5 text-xs font-medium text-muted-foreground">
                        <Globe className="h-3.5 w-3.5" />
                        <span>{t("language")}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-1 p-1 rounded-[12px] bg-secondary/70 border border-border/60">
                        {(
                          [
                            { code: "uk", label: "Українська" },
                            { code: "en", label: "English" },
                          ] as const
                        ).map((item) => {
                          const isActive = locale === item.code;
                          return (
                            <button
                              key={item.code}
                              type="button"
                              onClick={() => handleLanguageChange(item.code)}
                              className={`h-8 rounded-[9px] text-xs transition-all cursor-pointer border ${
                                isActive
                                  ? "bg-background text-foreground font-semibold border-border/80 shadow-sm"
                                  : "border-transparent text-muted-foreground font-medium hover:text-foreground"
                              }`}
                            >
                              {item.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Theme Switcher */}
                    <div>
                      <div className="flex items-center gap-1.5 px-1 mb-1.5 text-xs font-medium text-muted-foreground">
                        <Sun className="h-3.5 w-3.5" />
                        <span>{t("theme")}</span>
                      </div>
                      <div className="grid grid-cols-3 gap-1 p-1 rounded-[12px] bg-secondary/70 border border-border/60">
                        {themeOptions.map((option) => {
                          const Icon = option.icon;
                          const isActive = mounted && theme === option.value;
                          return (
                            <button
                              key={option.value}
                              type="button"
                              onClick={() => setTheme(option.value)}
                              className={`flex items-center justify-center gap-1.5 h-8 px-1.5 rounded-[9px] text-xs transition-all cursor-pointer border ${
                                isActive
                                  ? "bg-background text-foreground font-semibold border-border/80 shadow-sm"
                                  : "border-transparent text-muted-foreground font-medium hover:text-foreground"
                              }`}
                            >
                              <Icon className="h-3.5 w-3.5 shrink-0" />
                              <span className="truncate">{option.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Auth Footer */}
                  <div className="h-px bg-border/60 my-1 mx-1" />
                  {currentUser ? (
                    <button
                      type="button"
                      onClick={() => {
                        setIsMenuOpen(false);
                        logoutMutation.mutate();
                      }}
                      disabled={logoutMutation.isPending}
                      className="w-full flex items-center gap-2.5 px-3 h-9 rounded-[12px] text-xs font-medium text-muted-foreground transition-colors cursor-pointer hover:bg-destructive-container hover:text-destructive disabled:opacity-50"
                    >
                      <LogOut className="h-3.5 w-3.5 shrink-0" />
                      <span>{tAuth("logout")}</span>
                    </button>
                  ) : (
                    <Button
                      variant="default"
                      size="sm"
                      onClick={() => {
                        setIsMenuOpen(false);
                        setIsAuthModalOpen(true);
                      }}
                      className="w-full h-9 gap-2 rounded-[12px] text-xs font-semibold bg-primary hover:bg-accent-active text-primary-foreground"
                    >
                      <UserIcon className="h-3.5 w-3.5" />
                      <span>{tAuth("signIn")}</span>
                    </Button>
                  )}
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>
      </header>

      {/* Global Goals Settings Modal */}
      <DailyGoalsModal
        isOpen={isGoalsModalOpen}
        onOpenChange={setIsGoalsModalOpen}
      />

      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onOpenChange={setIsAuthModalOpen}
      />
    </>
  );
}
