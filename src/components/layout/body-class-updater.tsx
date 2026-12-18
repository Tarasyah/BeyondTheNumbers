// src/components/layout/body-class-updater.tsx
"use client";

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

export function BodyClassNameUpdater() {
  const pathname = usePathname();

  useEffect(() => {
    const body = document.body;
    const isDashboardOrChronology =
      pathname === '/' || pathname === '/chronology' || pathname === '/lebanon';

    body.classList.remove('dashboard-bg', 'non-dashboard-bg');
    body.classList.add(isDashboardOrChronology ? 'dashboard-bg' : 'non-dashboard-bg');
  }, [pathname]);

  return null;
}
