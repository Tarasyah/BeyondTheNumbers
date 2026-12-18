// src/app/martyrs/martyrs-client-page.tsx
"use client";

import { useState, useTransition, useEffect, useRef } from 'react';
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Martyr } from "@/lib/types";
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { LoaderCircle, Search, X } from 'lucide-react';
import { fetchMartyrs } from './actions';
import { DAILY_DATASET_TTL_MS, getClientCache, setClientCache } from '@/lib/client-cache';

const MARTYRS_PER_PAGE = 60;

const SEARCH_DEBOUNCE_MS = 450;
const MIN_SEARCH_CHARS = 2;

function getCacheKey(sort: string, search: string, page: number) {
  return `martyrs:v2:${sort}:${search.toLowerCase()}:${page}`;
}

function MartyrCard({ martyr }: { martyr: Martyr }) {
  return (
    <div className="bg-card/30 border border-border/30 rounded-lg p-4 text-center transition-transform duration-200 flex flex-col justify-between hover:-translate-y-0.5 hover:border-primary/40 min-h-[112px]">
      <h3 className="text-base md:text-lg font-semibold text-foreground leading-snug break-words">
        {martyr.en_name || 'Name not available'}
      </h3>
      <p className="text-sm text-muted-foreground mt-2 tabular-nums">
        Age: <span className="font-medium text-foreground/85">{martyr.age ?? 'Unknown'}</span>
      </p>
    </div>
  );
}

function MartyrGridSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
      {Array.from({ length: 12 }).map((_, i) => (
        <div
          key={i}
          className="bg-card/20 border border-border/20 rounded-lg p-4 flex flex-col items-center justify-between min-h-[112px]"
        >
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-4 w-20 mt-3" />
        </div>
      ))}
    </div>
  );
}

export function MartyrsClientPage({ initialMartyrs }: { initialMartyrs: Martyr[] }) {
  const [martyrs, setMartyrs] = useState<Martyr[]>(initialMartyrs);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(initialMartyrs.length === MARTYRS_PER_PAGE);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sortOrder, setSortOrder] = useState('latest');
  const [isPending, startTransition] = useTransition();
  const [isLoading, setIsLoading] = useState(false);
  const isFirstRender = useRef(true);

  // Seed cache with initial SSR data on mount
  useEffect(() => {
    if (initialMartyrs.length > 0) {
      setClientCache(getCacheKey('latest', '', 1), initialMartyrs, DAILY_DATASET_TTL_MS);
    }
  }, [initialMartyrs]);

  // Debounce search input (450ms) and enforce >= 2 characters for DB query
  useEffect(() => {
    const trimmed = searchInput.trim();
    const effective = trimmed.length >= MIN_SEARCH_CHARS ? trimmed : '';

    const timer = window.setTimeout(() => {
      setDebouncedSearch(effective);
    }, SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Fetch page 1 when sortOrder or debouncedSearch changes
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const cacheKey = getCacheKey(sortOrder, debouncedSearch, 1);
    const cached = getClientCache<Martyr[]>(cacheKey);

    if (cached) {
      setMartyrs(cached);
      setPage(1);
      setHasMore(cached.length === MARTYRS_PER_PAGE);
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);

    startTransition(async () => {
      const fresh = await fetchMartyrs({
        page: 1,
        sort: sortOrder,
        search: debouncedSearch,
      });
      if (cancelled) return;
      setClientCache(cacheKey, fresh, DAILY_DATASET_TTL_MS);
      setMartyrs(fresh);
      setPage(1);
      setHasMore(fresh.length === MARTYRS_PER_PAGE);
      setIsLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [sortOrder, debouncedSearch]);

  const handleLoadMore = () => {
    if (!hasMore || isPending || isLoading) return;

    const nextPage = page + 1;
    const cacheKey = getCacheKey(sortOrder, debouncedSearch, nextPage);
    const cached = getClientCache<Martyr[]>(cacheKey);

    if (cached) {
      setMartyrs((prev) => [...prev, ...cached]);
      setPage(nextPage);
      if (cached.length < MARTYRS_PER_PAGE) setHasMore(false);
      return;
    }

    startTransition(async () => {
      const newMartyrs = await fetchMartyrs({
        page: nextPage,
        sort: sortOrder,
        search: debouncedSearch,
      });
      setClientCache(cacheKey, newMartyrs, DAILY_DATASET_TTL_MS);
      if (newMartyrs.length > 0) {
        setMartyrs((prev) => [...prev, ...newMartyrs]);
        setPage(nextPage);
        if (newMartyrs.length < MARTYRS_PER_PAGE) setHasMore(false);
      } else {
        setHasMore(false);
      }
    });
  };

  const handleSortChange = (newSortOrder: string) => {
    if (newSortOrder === sortOrder) return;
    setSortOrder(newSortOrder);
  };

  const showMinCharsHint = searchInput.trim().length === 1;

  return (
    <div className="container mx-auto px-4 py-6 md:p-8">
      <header className="text-center my-8 md:my-12">
        <h1 className="text-4xl sm:text-5xl md:text-8xl font-extrabold tracking-tighter mb-4">
          <span className="text-primary">Don't Forget</span>
          <span className="block text-foreground">Their Names</span>
        </h1>
        <p className="text-muted-foreground italic mt-6 max-w-3xl mx-auto text-sm md:text-base">
          Never think of those martyred in the cause of Allah as dead. In fact, they are alive with their Lord, well provided for, rejoicing in Allah’s bounties and being delighted for those yet to join them. There will be no fear for them, nor will they grieve. (Quran 3:169-170)
        </p>
      </header>

      <div className="flex flex-col sm:flex-row justify-center items-center mb-3 gap-3 md:gap-4">
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Search names (min. 2 chars)..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full bg-card/60 pl-9 pr-9 min-h-[44px]"
            aria-label="Search martyrs by name"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <Select value={sortOrder} onValueChange={handleSortChange}>
          <SelectTrigger className="w-full max-w-xs sm:w-[190px] bg-card/60 min-h-[44px]">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="latest">Latest</SelectItem>
            <SelectItem value="name-asc">Name (A-Z)</SelectItem>
            <SelectItem value="name-desc">Name (Z-A)</SelectItem>
            <SelectItem value="age-asc">Age (Youngest)</SelectItem>
            <SelectItem value="age-desc">Age (Oldest)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="text-center mb-6 min-h-[20px]">
        {showMinCharsHint && (
          <p className="text-xs text-muted-foreground">
            Type at least 2 characters to search the database.
          </p>
        )}
      </div>

      {isLoading ? (
        <MartyrGridSkeleton />
      ) : martyrs.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground">
            No matching records found{debouncedSearch ? ` for "${debouncedSearch}"` : ''}.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {martyrs.map((martyr) => (
              <MartyrCard key={martyr.id} martyr={martyr} />
            ))}
          </div>

          {hasMore && (
            <div className="text-center mt-10">
              <Button
                onClick={handleLoadMore}
                variant="outline"
                size="lg"
                disabled={isPending}
                className="min-h-[44px] px-8"
              >
                {isPending && <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />}
                {isPending ? 'Loading...' : 'Load More'}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
