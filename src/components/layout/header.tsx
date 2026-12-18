// src/components/layout/header.tsx
"use client";

import { useState, useEffect, useRef, useCallback, type MouseEvent } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { Menu, X } from 'lucide-react';
import { useTabTransition } from '@/components/layout/tab-transition';

const navLinks = [
  { href: '/', label: 'Dashboard' },
  { href: '/lebanon', label: 'Lebanon' },
  { href: '/martyrs', label: 'Martyrs' },
  { href: '/chronology', label: 'Chronology' },
  { href: '/feed', label: 'Voices' },
] as const;

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [headerHidden, setHeaderHidden] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const lastScrollY = useRef(0);
  const menuRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const { navigateWithTransition } = useTabTransition();

  const handleScroll = useCallback(() => {
    const currentScrollY = window.scrollY;
    setScrolled(currentScrollY > 10);
    if (currentScrollY > lastScrollY.current && currentScrollY > 100) {
      setHeaderHidden(true);
    } else {
      setHeaderHidden(false);
    }
    lastScrollY.current = currentScrollY;
  }, []);

  useEffect(() => {
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  useEffect(() => {
    const handleClickOutside = (event: globalThis.MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNavClick = (
    e: MouseEvent<HTMLAnchorElement>,
    href: string,
    label: string
  ) => {
    setIsMenuOpen(false);
    // Preserve native new-tab/modifier clicks
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    if (href === pathname) {
      e.preventDefault();
      return;
    }
    e.preventDefault();
    navigateWithTransition(href, label);
  };

  return (
    <header id="main-header" className={cn({ scrolled, 'header-hidden': headerHidden })}>
      <div className="header-gradient" />
      <div className="header-container">
        <div className="header-bg" />

        <Link
          href="/"
          prefetch={false}
          onClick={(e) => handleNavClick(e, '/', 'Dashboard')}
          className="flex items-center space-x-2 min-h-[44px]"
        >
          <span className={cn("font-bold tracking-tight", scrolled ? "text-foreground" : "text-white")}>
            Beyond the <span className="text-primary">Numbers</span>
          </span>
        </Link>

        <nav className="desktop-nav" aria-label="Primary navigation">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                prefetch={false}
                onClick={(e) => handleNavClick(e, link.href, link.label)}
                className={cn(
                  "nav-link relative py-2 px-1",
                  isActive && "active"
                )}
                aria-current={isActive ? 'page' : undefined}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5">
          <ThemeToggle />

          {/* Mobile menu */}
          <div className="mobile-menu-container md:hidden" ref={menuRef}>
            <button
              id="mobile-menu-btn"
              type="button"
              aria-label="Toggle Menu"
              aria-expanded={isMenuOpen}
              onClick={() => setIsMenuOpen((prev) => !prev)}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center"
            >
              {isMenuOpen ? <X /> : <Menu />}
            </button>
            <div id="mobile-menu-dropdown" className={cn("mobile-menu-dropdown", { open: isMenuOpen })}>
              {navLinks.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    prefetch={false}
                    className={cn(
                      "menu-item flex items-center min-h-[44px] rounded-md",
                      isActive && "text-primary font-semibold bg-primary/10"
                    )}
                    onClick={(e) => handleNavClick(e, link.href, link.label)}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
