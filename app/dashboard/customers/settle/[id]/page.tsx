"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { SettleCreditView } from "./_components/SettleCreditView";

export default function SettleCreditPage() {
  const params = useParams();
  const id = Number(params.id);
  const customerId = Number.isNaN(id) ? null : id;

  return (
    <Suspense fallback={null}>
      <SettleCreditView customerId={customerId} />
    </Suspense>
  );
}
