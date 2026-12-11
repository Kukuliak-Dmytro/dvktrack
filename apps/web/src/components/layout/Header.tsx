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
  Check,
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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

  const ActiveThemeIcon = mounted
    ? theme === "dark"
      ? Moon
      : theme === "system"
      ? Monitor
      : Sun
    : Sun;

  const languageOptions = [
    { code: "uk", label: "Українська" },
    { code: "en", label: "English" },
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
            <DropdownMenu open={isMenuOpen} onOpenChange={setIsMenuOpen}>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label={t("menu")}
                  className="inline-flex items-center justify-center h-9 w-9 rounded-[12px] border border-border/80 bg-background text-foreground transition-all cursor-pointer hover:border-border-active hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {isMenuOpen ? (
                    <X className="h-4 w-4 text-foreground" />
                  ) : (
                    <Menu className="h-4 w-4 text-foreground" />
                  )}
                </button>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                sideOffset={8}
                className="w-60"
              >
                {/* Account Summary */}
                {currentUser && (
                  <>
                    <DropdownMenuLabel className="flex items-center gap-2 px-2 py-1 font-normal">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-accent-container text-[11px] font-bold text-primary">
                        {userInitial}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-foreground truncate leading-tight">
                          {userDisplayName}
                        </p>
                        <p className="text-[10px] text-muted-foreground truncate leading-tight">
                          {currentUser.email}
                        </p>
                      </div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                  </>
                )}

                {/* Mobile Navigation Links (Authenticated users only) */}
                {currentUser && (
                  <>
                    <DropdownMenuGroup className="md:hidden">
                      {navLinks.map((link) => {
                        const Icon = link.icon;
                        return (
                          <DropdownMenuItem
                            key={link.href}
                            asChild
                            className={
                              link.isActive
                                ? "bg-primary/15 text-foreground font-medium"
                                : undefined
                            }
                          >
                            <Link href={link.href}>
                              <Icon
                                className={
                                  link.isActive ? "text-primary" : undefined
                                }
                              />
                              <span>{link.label}</span>
                            </Link>
                          </DropdownMenuItem>
                        );
                      })}
                    </DropdownMenuGroup>
                    <DropdownMenuSeparator className="md:hidden" />
                  </>
                )}

                {/* Goals & Preferences */}
                <DropdownMenuGroup>
                  {currentUser && (
                    <DropdownMenuItem
                      onSelect={() => setIsGoalsModalOpen(true)}
                    >
                      <Target />
                      <span>{t("goals")}</span>
                      {goals?.calories ? (
                        <span className="ml-auto text-xs text-muted-foreground/70 tabular-nums">
                          {goals.calories}
                        </span>
                      ) : null}
                    </DropdownMenuItem>
                  )}

                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger>
                      <Globe />
                      <span>{t("language")}</span>
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent>
                      {languageOptions.map((item) => {
                        const isActive = locale === item.code;
                        return (
                          <DropdownMenuItem
                            key={item.code}
                            onSelect={() => handleLanguageChange(item.code)}
                          >
                            <Globe />
                            <span>{item.label}</span>
                            {isActive && (
                              <Check className="ml-auto text-primary" />
                            )}
                          </DropdownMenuItem>
                        );
                      })}
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>

                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger>
                      <ActiveThemeIcon />
                      <span>{t("theme")}</span>
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent>
                      {themeOptions.map((option) => {
                        const Icon = option.icon;
                        const isActive = mounted && theme === option.value;
                        return (
                          <DropdownMenuItem
                            key={option.value}
                            onSelect={() => setTheme(option.value)}
                          >
                            <Icon />
                            <span>{option.label}</span>
                            {isActive && (
                              <Check className="ml-auto text-primary" />
                            )}
                          </DropdownMenuItem>
                        );
                      })}
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                </DropdownMenuGroup>

                {/* Auth Footer */}
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  {currentUser ? (
                    <DropdownMenuItem
                      variant="destructive"
                      disabled={logoutMutation.isPending}
                      onSelect={() => logoutMutation.mutate()}
                    >
                      <LogOut />
                      <span>{tAuth("logout")}</span>
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem
                      onSelect={() => setIsAuthModalOpen(true)}
                    >
                      <UserIcon />
                      <span>{tAuth("signIn")}</span>
                    </DropdownMenuItem>
                  )}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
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
