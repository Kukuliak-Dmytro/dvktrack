"use client";
import { useState } from "react";
import { startOfMonth, isSameMonth } from "date-fns";
import { NutrientProgressCalendar } from "./NutrientProgressCalendar";
import { NutritionGoalChart } from "./NutritionGoalChart";
import { DailyFoodDiary } from "./DailyFoodDiary";
import { useCurrentUser } from "@/app/hooks/useAuth";
import { AuthCard } from "@/components/auth/AuthCard";
import { Loader2 } from "lucide-react";

export default function DashboardClient() {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [visibleMonth, setVisibleMonth] = useState<Date>(() =>
    startOfMonth(new Date())
  );
  const { data: currentUser, isLoading } = useCurrentUser();

  const handleSelectDate = (date: Date) => {
    setSelectedDate(date);
    if (!isSameMonth(date, visibleMonth)) {
      setVisibleMonth(startOfMonth(date));
    }
  };

  if (isLoading) {
    return (
      <div className="w-full flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="w-full flex flex-col items-center justify-center min-h-[75vh] px-4 py-8 animate-in fade-in duration-300">
        <AuthCard />
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full gap-5 my-2 animate-in fade-in duration-300">
      {/* 1. Interactive Analytics: Calendar and Multi-metric Goal Chart synced by month */}
      <NutrientProgressCalendar
        selectedDate={selectedDate}
        onSelectDate={handleSelectDate}
        visibleMonth={visibleMonth}
        onMonthChange={setVisibleMonth}
      />

      <NutritionGoalChart
        selectedDate={selectedDate}
        onSelectDate={handleSelectDate}
        visibleMonth={visibleMonth}
      />

      {/* 2. Detailed Food Diary for the Selected Date */}
      <DailyFoodDiary
        selectedDate={selectedDate}
        onSelectDate={handleSelectDate}
      />
    </div>
  );
}
