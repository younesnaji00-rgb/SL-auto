'use client';

import React from 'react';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import AppSidebar from '@/components/layout/sidebar';
import { CompagnieLogosPreload } from '@/components/layout/compagnie-logos-preload';
import Header from '@/components/layout/header';
import { OfflineIndicator } from '@/components/offline-indicator';
import { TrialBanner } from '@/components/trial-banner';
import { GpsPublisherHost } from '@/components/gps-publisher-host';
import { CurrentUserProvider, useCurrentUser } from '@/hooks/use-current-user';
import { useVisibleNav } from '@/hooks/use-visible-nav';
import { WorkspaceTabsProvider } from '@/hooks/use-workspace-tabs';
import { PageChromeProvider, SkipToContent } from '@/components/layout/page-chrome';
import { ShellUiProvider } from '@/components/layout/shell-ui';
import WorkspaceTabs from '@/components/layout/workspace-tabs';
import MobileNav, { useBottomBarState } from '@/components/layout/mobile-nav';
import { useRouter, usePathname } from 'next/navigation';
import { PageLoader } from '@/components/ui/page-loader';
import { TutorialLauncher } from '@/components/tutorial/tutorial-launcher';
import { Button } from '@/components/ui/button';
import { canOpenPath } from '@/lib/role-access';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n';

/** Routes that want to use the full inset width (no padding, no max-w cap). */
const FULL_WIDTH_ROUTES = ['/devis-editor'];
/** Record pages own their padding (sticky record bar must span the inset). */
const FLUSH_ROUTE_PATTERNS = [/^\/dossiers\/[^/]+$/];
/** List pages whose data table should take over the freed width on wide
 *  monitors: keep the shell padding + centring but drop the 1600px cap
 *  (owner request 2026-09-03 — dossiers list only; every other page keeps
 *  the capped column). */
const UNCAPPED_ROUTES = ['/dossiers'];

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { firebaseUser, loading, profile, signOut } = useCurrentUser();
  const { items: navItems } = useVisibleNav();
  const pathname = usePathname() || '';
  const router = useRouter();
  const t = useT();

  React.useEffect(() => {
    if (!loading && !firebaseUser) {
      router.replace('/login');
    }
  }, [loading, firebaseUser, router]);

  // The pages of their own navigation only (owner rulings 2026-09-25 and
  // 2026-10-01, lib/role-access.ts canOpenPath):
  // - the agent de terrain — missions and their dashboard (no image or
  //   document leaves the app through them);
  // - a « responsable des … » — the pages of their side and their team's
  //   dashboard, plus the pages that side opens (the devis editor from the
  //   chiffrage queue); nothing of the other sides.
  // A typed URL to any other page lands back on their first page instead of
  // rendering.
  const isAgent = profile?.role === 'Agent de Terrain';
  const scope = profile?.accessScope ?? null;
  const offLimits =
    !!profile &&
    !profile.noAccess &&
    !canOpenPath(pathname, { role: profile.role, scope }, navItems.map((i) => i.href));
  // Home = a page of their own navigation, so the redirect can never loop
  // (a per-user deny can hide the role's usual first page).
  const firstPage = navItems.find((i) => i.roles !== null)?.href ?? '/signaler-bug';
  const home = isAgent && navItems.some((i) => i.href === '/assignations-atg') ? '/assignations-atg' : firstPage;
  React.useEffect(() => {
    if (offLimits) router.replace(home);
  }, [offLimits, home, router]);

  if (loading || offLimits) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <PageLoader label={t('Chargement...')} />
      </div>
    );
  }

  if (!firebaseUser) {
    return null;
  }

  // A role name that opens no page (lib/role-access.ts): say so, instead of
  // the landing redirect looping on « Chargement… ».
  if (profile?.noAccess) {
    return <NoAccessScreen label={profile.roleLabel || profile.role} onSignOut={signOut} />;
  }

  return <>{children}</>;
}

function NoAccessScreen({ label, onSignOut }: { label: string; onSignOut: () => Promise<void> }) {
  const t = useT();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6">
      <div role="alert" className="max-w-md space-y-3 text-center">
        <h1 className="t-heading">{t('Aucun accès pour ce rôle')}</h1>
        <p className="text-sm text-ink-3">
          {t('Le rôle')} « {label} » {t('ne donne accès à aucune page. Contactez un administrateur.')}
        </p>
        <Button type="button" variant="outline" onClick={() => void onSignOut()}>
          {t('Se déconnecter')}
        </Button>
      </div>
    </div>
  );
}

function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '';
  const fullWidth =
    FULL_WIDTH_ROUTES.some((r) => pathname === r || pathname.startsWith(`${r}/`)) ||
    FLUSH_ROUTE_PATTERNS.some((re) => re.test(pathname));
  const uncapped = UNCAPPED_ROUTES.some((r) => pathname === r);

  // ONE bottom bar at a time (mobile-synthesis §2): the nav bar, a page's
  // <BottomActionBar>, or nothing (keyboard open / phone landscape). The
  // height lands in `--bottom-bar` so the page scroller, the toasts and the
  // sheets all clear whatever is actually there.
  const bottomBar = useBottomBarState();
  const bottomBarHeight =
    bottomBar === 'nav'
      ? 'calc(56px + env(safe-area-inset-bottom))'
      : bottomBar === 'action'
        ? 'calc(56px + env(safe-area-inset-bottom))'
        : '0px';

  return (
    <div
      className="relative flex h-svh w-full overflow-hidden"
      data-bottom-bar={bottomBar}
      style={{ ['--bottom-bar' as string]: bottomBarHeight }}
    >
      <SkipToContent />
      <CompagnieLogosPreload />
      <AppSidebar />
      <SidebarInset className="flex h-svh flex-col overflow-hidden transition-[margin,width] duration-300 ease-standard motion-reduce:transition-none">
        <Header />
        <TrialBanner />
        <OfflineIndicator />
        <GpsPublisherHost />
        <WorkspaceTabs />
        <main
          id="main-content"
          // THIS element is the page scroller (the viewport never scrolls) —
          // the gutter must be reserved here or a filter/tab change that
          // shrinks the content below one screen drops the scrollbar and
          // shifts the centered column (owner 2026-09-02, « par compagnie »).
          //
          // `scroll-padding-top` keeps hash targets and `scrollIntoView` clear
          // of the sticky phone bars (top bar 48 + a page's own sticky row).
          className="min-h-0 flex-1 overflow-y-auto bg-background/35 [scrollbar-gutter:stable] scroll-pt-[104px] md:scroll-pt-0"
          style={{ paddingBottom: 'var(--bottom-bar, 0px)' }}
          tabIndex={-1}
        >
          <div
            className={cn(
              fullWidth
                ? 'w-full'
                : cn('mx-auto p-3 md:p-5 lg:px-6 lg:py-5', uncapped ? 'max-w-none' : 'max-w-[1600px]'),
            )}
          >
            {children}
          </div>
        </main>
        <MobileNav />
        <TutorialLauncher />
      </SidebarInset>
    </div>
  );
}

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <CurrentUserProvider>
      <AuthGuard>
        <PageChromeProvider>
          <WorkspaceTabsProvider>
            {/* The nav rests as an icon rail and opens on hover (owner ruling
                2026-09-09) — the reading surface keeps the width by default. */}
            <SidebarProvider defaultOpen={false}>
              <ShellUiProvider>
                <AppShell>{children}</AppShell>
              </ShellUiProvider>
            </SidebarProvider>
          </WorkspaceTabsProvider>
        </PageChromeProvider>
      </AuthGuard>
    </CurrentUserProvider>
  );
}
