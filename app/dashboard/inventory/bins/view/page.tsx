"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { BinViewContent } from "./_components/BinViewContent";

function BinViewInner() {
  const params = useSearchParams();
  return (
    <BinViewContent
      aisle={params.get("aisle") ?? ""}
      shelf={params.get("shelf") ?? ""}
    />
  );
}

export default function BinViewPage() {
  return (
    <Suspense fallback={null}>
      <BinViewInner />
    </Suspense>
  );
}
