'use client';

/**
 * Tableau de bord — one dashboard per role (owner 2026-09-06).
 *
 *   Gestionnaire · Chiffreur · Agent de Terrain → their own operational view
 *   (docs/research/dashboard-*.md: work-item age against the SLA, WIP, the
 *   smallest actionable set first, self-referenced figures only).
 *   Admin · Directeurs → Direction + three tabs (one per role) summarising the
 *   team, with a per-user toggle that shows that person's dashboard unchanged.
 *   Responsable des gestionnaires / chiffreurs / agents de terrain → that one
 *   team's tab only (owner ruling 2026-10-01; lib/role-access.ts).
 *
 * The page carries no period selector: every caption prints its own window
 * (« 30 août – 6 sept. », « maintenant »), and a freshness stamp says the
 * figures are live. Analytical views (funnel, cycle time, trends, compagnie
 * split) live on Suivi d'équipe.
 */

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PageHeader } from '@/components/layout/page-header';
import { useT } from '@/i18n';
import { useCurrentUser } from '@/hooks/use-current-user';
import { landingPathFor } from '@/lib/role-landing';
import { useDashboardData } from './use-dashboard-data';
import { useMissingDossierIds } from '@/hooks/use-missing-dossiers';
import { withoutDeletedDossiers } from '@/hooks/use-rappels';
import { useChiffreurs } from '@/hooks/use-chiffreurs';
import { useAssignableChiffreurs } from '@/hooks/use-assignable-chiffreurs';
import { directoryIdsFor } from '@/lib/chiffreur-identity';
import { buildDashboardSla } from './metrics';
import { Freshness } from './ui';
import { GestionnaireDashboard } from './gestionnaire-dashboard';
import { ChiffreurDashboard } from './chiffreur-dashboard';
import { TerrainDashboard } from './terrain-dashboard';
import { AdminDashboard } from './admin-dashboard';
// Phone (mobile redesign 2026-09-14): one column — KPI line + blocks — from the
// same metric layer; the admin shell handles its own phone branch.
import { useIsPhone } from '@/hooks/use-viewport-class';
import { PhoneChiffreurDashboard, PhoneGestionnaireDashboard, PhoneTerrainDashboard } from './phone-dashboard';

const ADMIN_ROLES = ['Admin', "Responsable d'équipe"];
// Chiffreur and Agent de terrain have no dashboard (owner 2026-12-17): the
// page sends them to their list, like any other role without one.
const PERSONAL_ROLES = ['Gestionnaire'];

export default function DashboardPage() {
  const t = useT();
  const { profile, loading: userLoading } = useCurrentUser();
  const router = useRouter();
  const role = profile?.role;
  const isAllowed = !!role && (ADMIN_ROLES.includes(role) || PERSONAL_ROLES.includes(role));

  useEffect(() => {
    if (userLoading || !role || isAllowed) return;
    router.replace(landingPathFor(role));
  }, [userLoading, role, isAllowed, router]);

  if (userLoading || !role || !isAllowed) {
    return <div className="py-12 text-sm text-muted-foreground">{t('Chargement...')}</div>;
  }
  return <DashboardInner role={role} />;
}

function DashboardInner({ role }: { role: string }) {
  const t = useT();
  const { profile } = useCurrentUser();
  const isAdmin = ADMIN_ROLES.includes(role);
  // A « Responsable des … » is an Admin of one team: no Direction view.
  const scope = profile?.accessScope ?? null;
  const isPhone = useIsPhone();
  // The workflow logs are the Direction view's « touches par dossier » — admin only.
  const data = useDashboardData({ withUsers: isAdmin, withWorkflow: isAdmin && !scope, withRappels: role === 'Gestionnaire' });
  const { dossiers, chiffrages, missions, holidays, loading } = data;
  // « Rappels non lus » leaves out the rappels of deleted dossiers, like
  // Mes rappels and the bell (QA GE-008).
  const missingRappelDossiers = useMissingDossierIds(useMemo(() => data.rappelsRecus.map((r) => r.dossierId), [data.rappelsRecus]));
  const rappelsRecus = useMemo(() => withoutDeletedDossiers(data.rappelsRecus, missingRappelDossiers), [data.rappelsRecus, missingRappelDossiers]);

  // One "now" per data change so every « maintenant » figure agrees — plus a
  // minute tick, so a dashboard left open overnight does not keep yesterday
  // as « aujourd'hui » (QA bug AT 010).
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setTick((n) => n + 1), 60_000);
    return () => window.clearInterval(id);
  }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const now = useMemo(() => new Date(), [dossiers, chiffrages, missions, tick]);
  const sla = useMemo(() => buildDashboardSla(dossiers, chiffrages, missions, holidays, now), [dossiers, chiffrages, missions, holidays, now]);
  // The chiffrages name their chiffreur by `chiffreurs` directory id: resolve
  // mine the same way the queue page does (QA bug 029).
  const { chiffreurs: chiffreurDirectory } = useChiffreurs();
  const { chiffreurs: chiffreurAccounts, loading: chiffreurAccountsLoading } = useAssignableChiffreurs();
  const person = useMemo(() => {
    if (!profile) return null;
    const base = { uid: profile.uid, nom: profile.nom, prenom: (profile as any).prenom, email: profile.email };
    return {
      ...base,
      // A gestionnaire's dashboard covers every dossier of the compagnies
      // their account was given (owner ruling 2026-10-14).
      compagnies: profile.compagnies ?? null,
      knownCompagnies: data.knownCompagnies,
      chiffreurDirectoryIds: directoryIdsFor(chiffreurDirectory, base),
      // What no chiffreur account owns is in a chiffreur's « Ma file » too.
      ...(profile.role === 'Chiffreur' && !chiffreurAccountsLoading ? { chiffreurAccounts } : {}),
    };
  }, [profile, chiffreurDirectory, chiffreurAccounts, chiffreurAccountsLoading, data.knownCompagnies]);

  // Admin has no subtitle (owner 2026-09-08): its header is ONE line — title,
  // freshness, the cohort window, the role tabs and the period strip — so
  // AdminDashboard renders its own PageHeader with those in `meta`/`actions`.
  const subtitle = isAdmin
    ? null
    : role === 'Chiffreur'
      ? t('Votre file, vos délais — telle que la file la découpe.')
      : role === 'Agent de Terrain'
        ? t('Où être ensuite, ce qui est en retard, les photos qui manquent.')
        : // Says whose dossiers these are (QA GE-006/007): every dossier of
          // the gestionnaire's compagnies, like their Dossiers list (owner
          // ruling 2026-10-14 — it replaced « the dossiers they created »).
          t('Les dossiers de vos compagnies : ce qui vous attend, ce qui attend un tiers, ce qui n’a pas bougé.');

  return (
    <div className={isPhone ? 'flex-1 space-y-2' : 'flex-1 space-y-6'}>
      {!isAdmin && (
        <PageHeader title={t('Tableau de bord')} subtitle={subtitle} size="compact" meta={<Freshness at={data.updatedAt} />} />
      )}
      {isAdmin && (
        <AdminDashboard
          dossiers={dossiers}
          chiffrages={chiffrages}
          missions={missions}
          users={data.users}
          workflowLogs={data.workflowLogs}
          sla={sla}
          holidays={holidays}
          now={now}
          loading={loading}
          updatedAt={data.updatedAt}
          scope={scope}
        />
      )}
      {isPhone && role === 'Gestionnaire' && (
        <PhoneGestionnaireDashboard dossiers={dossiers} chiffrages={chiffrages} sla={sla} rappelsRecus={rappelsRecus} holidays={holidays} now={now} person={person} loading={loading} />
      )}
      {isPhone && role === 'Chiffreur' && <PhoneChiffreurDashboard chiffrages={chiffrages} dossiers={dossiers} holidays={holidays} now={now} person={person} loading={loading} />}
      {isPhone && role === 'Agent de Terrain' && <PhoneTerrainDashboard missions={missions} dossiers={dossiers} holidays={holidays} now={now} person={person} loading={loading} />}
      {!isPhone && role === 'Gestionnaire' && (
        <GestionnaireDashboard dossiers={dossiers} chiffrages={chiffrages} sla={sla} rappelsRecus={rappelsRecus} holidays={holidays} now={now} person={person} loading={loading} />
      )}
      {!isPhone && role === 'Chiffreur' && <ChiffreurDashboard chiffrages={chiffrages} dossiers={dossiers} holidays={holidays} now={now} person={person} loading={loading} />}
      {!isPhone && role === 'Agent de Terrain' && <TerrainDashboard missions={missions} dossiers={dossiers} holidays={holidays} now={now} person={person} loading={loading} />}
    </div>
  );
}
