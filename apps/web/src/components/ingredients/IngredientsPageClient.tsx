"use client";

import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import IngredientsContentClient from "./IngredientsContentClient";

function IngredientsLoading() {
  return (
    <div className="flex justify-center items-center h-64 rounded-[16px] border border-border/80 bg-card shadow-sm">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  );
}

export default function IngredientsPageClient() {
  return (
    <div className="w-full py-6 flex flex-col gap-5 max-w-5xl mx-auto px-4">
      <Suspense fallback={<IngredientsLoading />}>
        <IngredientsContentClient />
      </Suspense>
    </div>
  );
}
