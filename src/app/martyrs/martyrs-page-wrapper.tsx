// src/app/martyrs/martyrs-page-wrapper.tsx
import type { Martyr } from "@/lib/types";
import { MartyrsClientPage } from "./martyrs-client-page";

export function MartyrsPageWrapper({ initialMartyrs }: { initialMartyrs: Martyr[] }) {
  return <MartyrsClientPage initialMartyrs={initialMartyrs} />;
}
