'use client';

/**
 * Top bar. Since 2026-12-18 (« Poste de travail » look) only phones have
 * one; on tablet and desktop the search, the rappels bell and the account
 * moved to the sidebar. Page-specific actions live in <PageHeader>.
 *
 * « Nouveau » is deliberately NOT here (owner ruling 2026-09-09): a dossier is
 * created from the dossiers page, where the list confirms the creation. A
 * global create button let it be pressed from contexts that then jump the user
 * somewhere else. The `c` hotkey and the command palette still open the dialog.
 *
 * Mobile pass (2026-09-06): below `md` this component renders <PhoneTopBar>
 * instead — 48 px, the page title in the bar, an up-link instead of the
 * breadcrumb, and the page's one primary action (mobile-synthesis §2). From
 * `md` (tablet) the bar below is used, with the sidebar collapsed to an icon
 * rail beside it.
 */

import React from 'react';
import PhoneTopBar from '@/components/layout/phone-top-bar';
import { useShellUi } from '@/components/layout/shell-ui';

const Header = () => {
  const { hideChrome } = useShellUi();
  // A page can claim the whole window (devis editor, comparison pane open).
  // It then owns the navigation it took away.
  if (hideChrome) return null;
  // Phones (< md): title, up-link, one action. Tablet and desktop: no top
  // bar (« Poste de travail » look, owner 2026-12-18 — 48 px back on every
  // page). Search, the rappels bell and the account live in the sidebar.
  return <PhoneTopBar />;
};

export default Header;
