// src/app/martyrs/actions.ts
"use server";

import { createPublicClient } from "@/utils/supabase/public";
import type { Martyr } from "@/lib/types";

const MARTYRS_PER_PAGE = 60;

type FetchMartyrsParams = {
  page: number;
  sort: string;
  search?: string;
};

export async function fetchMartyrs({
  page,
  sort,
  search = "",
}: FetchMartyrsParams): Promise<Martyr[]> {
  const supabase = createPublicClient();
  const safePage = Math.max(1, page);
  const from = (safePage - 1) * MARTYRS_PER_PAGE;
  const to = from + MARTYRS_PER_PAGE - 1;

  // Select only columns rendered in UI to minimize Supabase egress
  let query = supabase
    .from("martyrs")
    .select("id, en_name, name, age")
    .range(from, to);

  const trimmedSearch = search.trim();
  if (trimmedSearch.length >= 2) {
    // Escape LIKE wildcards and commas so `.or()` filter syntax remains safe
    const escaped = trimmedSearch
      .replace(/[%_,()]/g, (ch) => (ch === "," || ch === "(" || ch === ")" ? " " : `\\${ch}`))
      .trim();
    if (escaped.length >= 2) {
      query = query.or(`en_name.ilike.%${escaped}%,name.ilike.%${escaped}%`);
    }
  }

  switch (sort) {
    case "name-asc":
      query = query.order("en_name", { ascending: true });
      break;
    case "name-desc":
      query = query.order("en_name", { ascending: false });
      break;
    case "age-asc":
      query = query.order("age", { ascending: true, nullsFirst: false });
      break;
    case "age-desc":
      query = query.order("age", { ascending: false, nullsFirst: false });
      break;
    case "latest":
    default:
      query = query.order("id", { ascending: false });
      break;
  }

  const { data, error } = await query;

  if (error) {
    console.error("Error fetching martyrs:", error);
    return [];
  }

  return (data as Martyr[]) || [];
}
