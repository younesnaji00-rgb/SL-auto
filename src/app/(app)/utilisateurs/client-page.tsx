'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { BRAND } from '@/lib/brand';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { PageHeader } from '@/components/layout/page-header';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardFooter,
} from '@/components/ui/card';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
  EmptyCell,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Search, Pencil, Trash2, X, User as UserIcon } from 'lucide-react';
import { IconChip } from '@/components/ui/icon-chip';
import { EmptyState } from '@/components/ui/empty-state';
import { SkeletonRow } from '@/components/ui/skeleton';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { CompagniesPicker } from '@/components/admin/compagnies-picker';
import { SitesPicker, normalizeSites } from '@/components/admin/sites-picker';
import { useAcceptedAreas } from '@/hooks/use-accepted-areas';
import { useToast } from '@/hooks/use-toast';
import { useCurrentUser } from '@/hooks/use-current-user';
import { canonicalRoleLabel, describeRole, roleKey, sameRole } from '@/lib/role-access';
import { useFirestore, useCollection, useFirebaseApp } from '@/firebase';
import { collection, setDoc, serverTimestamp, doc, deleteDoc, query, where, addDoc } from 'firebase/firestore';
import { getDocs } from '@/lib/firestore-logged';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
import { Check, ChevronsUpDown, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, connectAuthEmulator } from 'firebase/auth';
import { useOptions } from '@/hooks/use-options';
import { OptionsManagerModal } from '@/components/modals/options-manager-modal';
import { usePersistedFilters } from '@/hooks/use-persisted-filters';
import { useT, t as translate } from '@/i18n';
// Mobile pass 2026-09-06 (mobile-synthesis §4): below md the 6-column user
// table becomes a card list (nom + rôle · zone/compagnies · statut) under a
// sticky search row, and the « Ajouter un utilisateur » form moves BELOW the
// list (a phone opens this page to look someone up, not to create).
import { useIsPhone } from '@/hooks/use-viewport-class';
import { FilterSheet, FilterSection, FilterSelect, AppliedChips, type AppliedChip } from '@/components/ui/filter-sheet';
// Mobile redesign 2026-09-14 (Phone.dc.html 571–583, turn 3 « création en
// Admin »): the search and the « Filtres » live in the top bar, the list is a
// column of RecordCards under a dashed « + Nouvel utilisateur » button, and
// the creation form opens as a full-screen sheet from the bar's « + ».
import { usePhoneChrome } from '@/components/layout/page-chrome';
import { RecordCardList, RecordCardListSkeleton } from '@/components/ui/record-card';
import { PhoneAdminCard, PhoneCreateButton, PhoneCreateHost } from '@/components/admin/phone-admin-list';

// Built lazily (at validation time) so zod error messages follow the active
// locale — never call t() at module top level.
const makeUserFormSchema = () => z.object({
  nom: z.string().min(1, translate("Le nom complet est requis.")),
  password: z.string().min(6, translate("Le mot de passe doit contenir au moins 6 caractères.")),
  confirmPassword: z.string(),
  role: z.string().min(1, translate("Le rôle est requis.")),
  compagnies: z.array(z.string()),
  // « Toutes les compagnies » = saved as an empty list, so the compagnies
  // added later are seen too (CompagniesPicker).
  toutesCompagnies: z.boolean(),
  zone: z.string().optional(),
  // Item 024 — cities the user covers. Multi-select (a user can be in
  // charge of multiple cities at once). Optional: empty = no site restriction.
  sites: z.array(z.string()).optional(),
}).refine(data => data.password === data.confirmPassword, {
  message: translate("Les mots de passe ne correspondent pas."),
  path: ["confirmPassword"],
}).superRefine((data, ctx) => {
  if (!data.toutesCompagnies && data.compagnies.length === 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: translate('Choisissez au moins une compagnie, ou cochez « Toutes les compagnies ».'),
      path: ['compagnies'],
    });
  }
  if (data.role === 'Agent de Terrain' && (!data.zone || data.zone.trim() === '')) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: translate("La zone est requise pour un Agent de Terrain."),
      path: ['zone'],
    });
  }
});

type UserFormData = z.infer<ReturnType<typeof makeUserFormSchema>>;

/** Generate a deterministic email from the user's full name */
function generateEmail(nom: string): string {
  const sanitized = nom
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // remove accents
    .replace(/[^a-z0-9\s]/g, '')     // remove special chars
    .trim()
    .replace(/\s+/g, '.');          // spaces → dots
  return `${sanitized}@${BRAND.authEmailDomain}`;
}

// Status chip helper — element-specs §11 (Carbon tag / dataviz: the same state
// always maps to the same status pair, text label always, never colour alone).
const statutVariant = (statut: string) => (statut === 'Actif' ? 'success' : 'danger');

export default function UtilisateursClientPage() {
  const t = useT();
  const db = useFirestore();
  const app = useFirebaseApp();
  const router = useRouter();
  const { canDelete, profile } = useCurrentUser();

  // Single source of truth: Firestore. Filter inactive entries client-side.
  const { options: dbRoles } = useOptions('options_roles');
  const { options: dbCompagnies } = useOptions('compagnies');
  const { options: dbAgentsRaw } = useOptions('options_agents');
  const { options: dbZones } = useOptions('options_zones');
  const { areas: acceptedAreas } = useAcceptedAreas();

  const roles = useMemo(() => dbRoles.filter(o => o.active !== false), [dbRoles]);
  const compagniesOptions = useMemo(() => dbCompagnies.filter(o => o.active !== false), [dbCompagnies]);
  const zones = useMemo(() => dbZones.filter(o => o.active !== false), [dbZones]);

  // Zone typeahead combobox state
  const [zonePopoverOpen, setZonePopoverOpen] = useState(false);
  const [zoneQuery, setZoneQuery] = useState('');

  const companyOptions = useMemo(() => compagniesOptions.map(c => ({ value: c.label, label: c.label })), [compagniesOptions]);

  const usersQuery = useMemo(() => collection(db, 'users'), [db]);
  const { data: userList, loading } = useCollection<any>(usersQuery);
  // The role filter's options: the Firestore list, then any other role an
  // account carries — each role once, whatever its spelling (QA #058).
  const roleFilterLabels = useMemo(() => {
    const out: string[] = [];
    const seen = new Set<string>();
    for (const label of [...roles.map((r) => r.label), ...(userList ?? []).map((u: any) => u.role)]) {
      const canonical = canonicalRoleLabel(label);
      if (!canonical || seen.has(roleKey(canonical))) continue;
      seen.add(roleKey(canonical));
      out.push(String(label).trim());
    }
    return out;
  }, [roles, userList]);

  const filterDefaults = { search: '', role: 'Tous' };
  const [filters, setFilters, clearFilter] = usePersistedFilters('utilisateurs', filterDefaults);

  // Round 9 item 001 — deep-link by email: when a user clicks a username
  // anywhere in the app (timeline / historique / etc.), they're routed to
  // /utilisateurs?email=<email>. Pre-fill the search filter so the matching
  // user surfaces immediately.
  const searchParams = useSearchParams();
  const emailParam = searchParams?.get('email') ?? '';
  useEffect(() => {
    if (emailParam && emailParam !== filters.search) {
      setFilters({ search: emailParam });
    }
    // Only react when the email param changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [emailParam]);
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  // PHONE — the creation form as a full-screen sheet (closed after a success).
  const [phoneCreateOpen, setPhoneCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; nom: string; self?: boolean } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const form = useForm<UserFormData>({
    resolver: (values, context, options) =>
      zodResolver(makeUserFormSchema())(values, context, options),
    defaultValues: {
      nom: '',
      password: '',
      confirmPassword: '',
      role: '',
      compagnies: [],
      toutesCompagnies: false,
      zone: '',
      sites: [],
    },
  });

  async function onSubmit(data: UserFormData) {
    if (!db || !app) return;
    setIsSubmitting(true);
    try {
      const email = generateEmail(data.nom);

      // Check if name already exists (case-insensitive via nomLowercase — task #45)
      const existingSnap = await getDocs(query(collection(db, 'users'), where('nomLowercase', '==', data.nom.trim().toLowerCase())));
      if (!existingSnap.empty) {
        toast({ variant: 'destructive', title: t('Erreur'), description: t('Un utilisateur avec ce nom existe déjà (insensible à la casse).') });
        setIsSubmitting(false);
        return;
      }

      // Auto-register zone in options_zones if it's new (Agent de Terrain only).
      const typedZone = (data.zone || '').trim();
      if (data.role === 'Agent de Terrain' && typedZone) {
        const zoneExists = dbZones.some(z => z.label.toLowerCase() === typedZone.toLowerCase());
        if (!zoneExists) {
          const maxOrder = dbZones.length > 0 ? Math.max(...dbZones.map(z => z.order)) : -1;
          await addDoc(collection(db, 'options_zones'), {
            label: typedZone,
            order: maxOrder + 1,
            active: true,
            createdAt: serverTimestamp(),
          });
        }
      }

      // Create Firebase Auth user using a secondary app instance
      // This avoids signing out the current admin
      const secondaryApp = initializeApp(app.options, 'secondary-auth');
      const secondaryAuth = getAuth(secondaryApp);
      // Same back end as the main app: without this, a local copy running on
      // the emulators created its accounts in the PRODUCTION Auth.
      if (process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATOR === 'true') {
        connectAuthEmulator(secondaryAuth, 'http://127.0.0.1:9099', { disableWarnings: true });
      }

      let uid: string;
      try {
        const cred = await createUserWithEmailAndPassword(secondaryAuth, email, data.password);
        uid = cred.user.uid;
      } finally {
        await deleteApp(secondaryApp);
      }

      const savedZone = data.role === 'Agent de Terrain' ? typedZone : '';

      // Store user in Firestore with Auth UID as document ID
      await setDoc(doc(db, 'users', uid), {
        nom: data.nom,
        nomLowercase: data.nom.trim().toLowerCase(),
        prenom: '',
        email: email,
        password: data.password, // stored so admin can see it
        role: data.role,
        compagnies: data.toutesCompagnies ? [] : data.compagnies,
        sites: normalizeSites(data.sites, acceptedAreas),
        zone: savedZone,
        statut: 'Actif',
        createdAt: serverTimestamp(),
        lastLogin: null,
      });

      // Sync to role-specific collections
      if (data.role === 'Agent de Terrain') {
        const { updateDoc } = await import('firebase/firestore');
        const existingAgents = await getDocs(query(collection(db, 'options_agents'), where('label', '==', data.nom)));
        if (existingAgents.empty) {
          const maxOrder = Math.max(0, ...dbAgentsRaw.map(o => o.order));
          await addDoc(collection(db, 'options_agents'), {
            label: data.nom,
            zone: savedZone,
            order: maxOrder + 1,
            active: true,
            createdAt: serverTimestamp(),
          });
        } else {
          // Keep the existing agent doc's zone in sync with the form value
          for (const d of existingAgents.docs) {
            await updateDoc(d.ref, { zone: savedZone });
          }
        }
      }

      if (data.role === 'Chiffreur') {
        // The directory entry carries the account's uid and login e-mail
        // from the start (QA bug 029): chiffrages name their chiffreur by
        // directory id, and without this link the new chiffreur's queue and
        // dashboard could only match on the name. An entry of the same name
        // is linked instead of being skipped.
        const { addDoc, updateDoc: updateDirectory } = await import('firebase/firestore');
        const existingChiffreurs = await getDocs(query(collection(db, 'chiffreurs'), where('nom', '==', data.nom)));
        if (existingChiffreurs.empty) {
          await addDoc(collection(db, 'chiffreurs'), {
            nom: data.nom,
            email: email.toLowerCase().trim(),
            uid,
            phone: '',
            active: true,
            createdAt: serverTimestamp(),
          });
        } else {
          await Promise.all(
            existingChiffreurs.docs
              .filter((d) => !d.data().uid || d.data().uid === uid)
              .map((d) => updateDirectory(d.ref, { uid, email: email.toLowerCase().trim(), updatedAt: serverTimestamp() })),
          );
        }
      }

      toast({
        title: t('Utilisateur ajouté'),
        description: `${data.nom} ${t('a été ajouté avec succès.')}`,
      });
      form.reset();
      setPhoneCreateOpen(false);
    } catch (error: any) {
      console.error(error);
      if (error.code === 'auth/email-already-in-use') {
        toast({ variant: 'destructive', title: t('Erreur'), description: t('Un compte avec ce nom existe déjà dans le système d\'authentification.') });
      } else {
        toast({ variant: 'destructive', title: t('Erreur lors de la création'), description: error.message || t('Erreur inconnue.') });
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  // Guard rails (addendum ter E / SaaSUI): the last Admin can never be
  // removed — prefer a disabled control with a reason over a failing action
  // (Norman: constraints beat warnings).
  const adminCount = useMemo(
    () => (userList ?? []).filter((u: any) => u.role === 'Admin').length,
    [userList],
  );
  const isLastAdmin = (user: any) => user?.role === 'Admin' && adminCount <= 1;

  const handleDelete = async (userId: string) => {
    const target = userList?.find((u: any) => u.id === userId);
    if (isLastAdmin(target)) {
      toast({ variant: 'destructive', title: t('Suppression impossible'), description: t('C’est le dernier compte Admin — créez-en un autre avant de supprimer celui-ci.') });
      setDeleteTarget(null);
      return;
    }
    setIsDeleting(true);
    try {
      const user = userList?.find((u: any) => u.id === userId);
      await deleteDoc(doc(db, 'users', userId));

      // Clean up role-specific collections
      if (user) {
        if (user.role === 'Agent de Terrain') {
          const snap = await getDocs(query(collection(db, 'options_agents'), where('label', '==', user.nom)));
          for (const d of snap.docs) await deleteDoc(d.ref);
        }
        if (user.role === 'Chiffreur') {
          const snap = await getDocs(query(collection(db, 'chiffreurs'), where('nom', '==', user.nom)));
          for (const d of snap.docs) await deleteDoc(d.ref);
        }
      }

      toast({ title: t('Utilisateur supprimé') });
    } catch (error) {
      console.error(error);
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  const filteredUsers = useMemo(() => {
    if (!userList) return [];
    return userList.filter((user: any) => {
      const searchLower = filters.search.toLowerCase();
      // Match search against nom, prenom, OR email — the last is required
      // so the deep-link `?email=` filter (item 001) actually finds users.
      const nameMatch =
        (user.nom || '').toLowerCase().includes(searchLower) ||
        (user.prenom || '').toLowerCase().includes(searchLower) ||
        (user.email || '').toLowerCase().includes(searchLower);
      // Same role whatever its spelling (canonicalRoleLabel): an account
      // saved as « directeur » is a Directeur (QA #058).
      const roleMatch = filters.role === 'Tous' || sameRole(user.role, filters.role);
      return nameMatch && roleMatch;
    });
  }, [userList, filters]);

  const hasActiveFilters = !!filters.search || filters.role !== 'Tous';
  const clearAllFilters = () => {
    clearFilter('role');
    setFilters({ search: '' });
  };

  /* ------------------------------------------------------------------ */
  /* Phone list — mobile-synthesis §4                                    */
  /* ------------------------------------------------------------------ */
  const isPhone = useIsPhone();
  const [phoneFiltersOpen, setPhoneFiltersOpen] = useState(false);
  const appliedChips: AppliedChip[] = [];
  if (filters.role !== 'Tous') {
    appliedChips.push({ key: 'role', label: `${t('Rôle :')} ${t(filters.role)}`, onRemove: () => clearFilter('role') });
  }
  const countUsersFor = (f: typeof filterDefaults) =>
    (userList ?? []).filter((user: any) => {
      const s = f.search.toLowerCase();
      const nameMatch =
        (user.nom || '').toLowerCase().includes(s) ||
        (user.prenom || '').toLowerCase().includes(s) ||
        (user.email || '').toLowerCase().includes(s);
      return nameMatch && (f.role === 'Tous' || sameRole(user.role, f.role));
    }).length;

  // PHONE top bar (design 845–850): count on the « Utilisateurs » chip, the
  // search field (« Nom, rôle… » format cue), the « Filtres » icon with its
  // badge and the filled « + » that opens the creation sheet. The bar paints
  // « Administration » + the area chips itself — no PageHeader title here.
  const phoneCreateLabel = t('Nouvel utilisateur');
  const phoneFilterCount = filters.role !== 'Tous' ? 1 : 0;
  usePhoneChrome(
    useMemo(
      () =>
        isPhone
          ? {
              count: loading ? null : filteredUsers.length,
              onSearchFocus: null,
              search: {
                value: filters.search,
                onChange: (v: string) => setFilters({ search: v }),
                placeholder: t('Nom, rôle…'),
                ariaLabel: t('Rechercher un utilisateur'),
                dataTour: 'usr-search',
              },
              filters: { count: phoneFilterCount, onOpen: () => setPhoneFiltersOpen(true), dataTour: 'usr-filter-role' },
              primaryAction: { label: phoneCreateLabel, icon: <Plus className="h-5 w-5" />, onClick: () => setPhoneCreateOpen(true), dataTour: 'usr-create' },
            }
          : null,
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [isPhone, loading, filteredUsers.length, filters.search, phoneFilterCount, phoneCreateLabel],
    ),
  );

  // Empty cell = « — » in ink-4 (element-specs §10: empty = "—", never a fake value).
  const emptyCell = <EmptyCell />;

  return (
    <div className="space-y-6">
      {/* Page header — element-specs §1 (Polaris Page: title = plural object,
          count pill). No action here: the inline form's submit is the page
          primary (GOV.UK button: one default button per page). */}
      <PageHeader
        title={t('Utilisateurs')}
        subtitle={t('Ajouter, gérer et assigner des rôles aux utilisateurs.')}
        count={loading ? undefined : filteredUsers.length}
        actions={
          !isPhone && (
            <Button onClick={() => setPhoneCreateOpen(true)} data-tour="usr-create">
              <Plus className="h-4 w-4" aria-hidden />
              {phoneCreateLabel}
            </Button>
          )
        }
      />

      {/* Original two-column layout (3d5629a): inline creation form left,
          « Gérer » card right. On a phone the two stack and the ORDER flips —
          the list first (lookup is the phone job), the creation form after. */}
      {/* The list takes the whole width; « Nouvel utilisateur » opens the
          creation form in a dialog (full-screen sheet on a phone). */}
      <div className="grid grid-cols-1 gap-6">
        {/* PHONE — the same form re-parented into the « Nouvel utilisateur »
            full-screen sheet (design 991–998); inline from md up. */}
        <PhoneCreateHost
          isPhone={isPhone}
          open={phoneCreateOpen}
          onOpenChange={setPhoneCreateOpen}
          title={phoneCreateLabel}
          desktopDialog
          dirty={form.formState.isDirty}
          onDiscard={() => form.reset()}
        >
        <div>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
              {/* Content card — element-specs §5 (Material 3 cards: container +
                  one topic; NN/g cards: "a few short, related pieces"): glass
                  edge, 24 px padding, t-heading title, 16 px between blocks. */}
              {/* The host's dialog / sheet carries the title and the frame. */}
              <Card className="border-0 bg-transparent shadow-none">
                {/* Form — element-specs §9 + addendum 4 (GOV.UK: "size inputs
                    to known lengths"; NN/g: field width matches the input):
                    chunked groups — identité / accès / affectations — rows 16
                    apart inside a group, 24 px between groups; password fields
                    content-sized, selects at their natural width; only the
                    name stays wide. Placeholders are format cues only. */}
                <CardContent className="space-y-5 p-0">
                  {/* Identité */}
                  <div className="space-y-4">
                  <FormField
                    control={form.control}
                    name="nom"
                    render={({ field }) => (
                      <FormItem className="space-y-1">
                        <FormLabel>{t('Nom complet')}</FormLabel>
                        <FormControl><Input {...field} autoComplete="off" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  </div>
                  {/* Accès */}
                  <div className="space-y-4">
                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem className="space-y-1">
                        <FormLabel>{t('Mot de passe')}</FormLabel>
                        <p className="t-caption">{t('Au moins 6 caractères')}</p>
                        <FormControl><Input type="password" autoComplete="new-password" className="max-w-[16rem]" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="confirmPassword"
                    render={({ field }) => (
                      <FormItem className="space-y-1">
                        <FormLabel>{t('Confirmez le mot de passe')}</FormLabel>
                        <FormControl><Input type="password" autoComplete="new-password" className="max-w-[16rem]" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="role"
                    render={({ field }) => (
                      <FormItem className="space-y-1">
                        {/* No gear: the role list is fixed — each role's
                            access is defined in lib/role-access.ts (owner
                            2026-10-01). */}
                        <FormLabel>{t('Rôle')}</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger className="max-w-[16rem]" data-tour="usr-role"><SelectValue placeholder={t('Sélectionnez un rôle')} /></SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {roleFilterLabels.map(label => <SelectItem key={label} value={label}>{t(label)}</SelectItem>)}
                          </SelectContent>
                        </Select>
                        {/* What the chosen role can do, in plain French, right
                            where it is assigned (addendum ter E). */}
                        {describeRole(field.value) && (
                          <p className="t-caption max-w-[24rem]">{t(describeRole(field.value) as string)}</p>
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  </div>
                  {/* Affectations */}
                  <div className="space-y-4">
                  <FormField
                    control={form.control}
                    name="compagnies"
                    render={({ field }) => (
                      <FormItem className="space-y-1">
                        <FormLabel>{t("Compagnies d'assurance")}</FormLabel>
                        <CompagniesPicker
                          all={form.watch('toutesCompagnies')}
                          onAllChange={(all) => {
                            form.setValue('toutesCompagnies', all);
                            form.clearErrors('compagnies');
                          }}
                          value={field.value}
                          onChange={field.onChange}
                          options={companyOptions}
                        />
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="sites"
                    render={({ field }) => (
                      <FormItem className="space-y-1">
                        <FormLabel>{t('Sites')} <span className="text-ink-4">({t('facultatif')})</span></FormLabel>
                        <SitesPicker value={field.value} onChange={field.onChange} />
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  {form.watch('role') === 'Agent de Terrain' && (
                    <FormField
                      control={form.control}
                      name="zone"
                      render={({ field }) => {
                        const trimmedQuery = zoneQuery.trim();
                        const normalize = (s: string) =>
                          s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
                        const qNorm = normalize(trimmedQuery);
                        const sortedZones = [...zones].sort((a, b) =>
                          a.label.localeCompare(b.label, 'fr', { sensitivity: 'base' })
                        );
                        const filteredZones = qNorm
                          ? sortedZones.filter(z => normalize(z.label).startsWith(qNorm))
                          : sortedZones;
                        const exactMatch = trimmedQuery
                          ? zones.some(z => normalize(z.label) === qNorm)
                          : true;
                        const selected = field.value || '';
                        return (
                          <FormItem className="flex flex-col space-y-1">
                            <div className="flex items-center justify-between">
                              <FormLabel>{t('Zone')}</FormLabel>
                              <OptionsManagerModal collectionName="options_zones" title={t('Zones')} />
                            </div>
                            <Popover open={zonePopoverOpen} onOpenChange={(open) => { setZonePopoverOpen(open); if (!open) setZoneQuery(''); }}>
                              <PopoverTrigger asChild>
                                <FormControl>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    role="combobox"
                                    aria-expanded={zonePopoverOpen}
                                    className={cn("w-full justify-between font-normal", !selected && "text-ink-3")}
                                  >
                                    {selected || t('Sélectionnez ou saisissez une zone')}
                                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 text-ink-3" />
                                  </Button>
                                </FormControl>
                              </PopoverTrigger>
                              <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                                <Command shouldFilter={false}>
                                  <div className="flex items-center border-b border-hairline px-3" cmdk-input-wrapper="">
                                    <Search className="mr-2 h-4 w-4 shrink-0 text-ink-3" />
                                    <input
                                      value={zoneQuery}
                                      onChange={(e) => setZoneQuery(e.target.value)}
                                      placeholder={t('Rechercher ou créer une zone')}
                                      className="flex h-10 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-ink-3"
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter' && trimmedQuery) {
                                          e.preventDefault();
                                          field.onChange(trimmedQuery);
                                          setZonePopoverOpen(false);
                                          setZoneQuery('');
                                        }
                                      }}
                                    />
                                  </div>
                                  <CommandList>
                                    {filteredZones.length === 0 && !trimmedQuery && (
                                      <CommandEmpty>{t('Aucune zone enregistrée. Tapez pour créer.')}</CommandEmpty>
                                    )}
                                    {filteredZones.length > 0 && (
                                      <CommandGroup>
                                        {filteredZones.map(z => (
                                          <CommandItem
                                            key={z.id}
                                            value={z.label}
                                            onSelect={() => {
                                              field.onChange(z.label);
                                              setZonePopoverOpen(false);
                                              setZoneQuery('');
                                            }}
                                          >
                                            <Check className={cn("mr-2 h-4 w-4", selected === z.label ? "opacity-100" : "opacity-0")} />
                                            {z.label}
                                          </CommandItem>
                                        ))}
                                      </CommandGroup>
                                    )}
                                    {trimmedQuery && !exactMatch && (
                                      <CommandGroup heading={t('Créer')}>
                                        <CommandItem
                                          value={`__create__${trimmedQuery}`}
                                          onSelect={() => {
                                            field.onChange(trimmedQuery);
                                            setZonePopoverOpen(false);
                                            setZoneQuery('');
                                          }}
                                        >
                                          <Plus className="mr-2 h-4 w-4" />
                                          {t('Créer')} «{trimmedQuery}»
                                        </CommandItem>
                                      </CommandGroup>
                                    )}
                                  </CommandList>
                                </Command>
                              </PopoverContent>
                            </Popover>
                            <FormMessage />
                          </FormItem>
                        );
                      }}
                    />
                  )}
                  </div>
                </CardContent>
                {/* Submit — element-specs §8 (GOV.UK: "use a default button for
                    the main call to action on a page"; Material 3: one filled
                    button per screen). THE page primary; label verb + noun. */}
                <CardFooter className="px-0 pb-0 pt-5">
                  <Button type="submit" className="w-full" loading={isSubmitting}>
                    {isSubmitting ? t('Création…') : t("Ajouter l'utilisateur")}
                  </Button>
                </CardFooter>
              </Card>
            </form>
          </Form>
        </div>
        </PhoneCreateHost>

        <div>
          <Card className="overflow-hidden max-md:border-0 max-md:bg-transparent max-md:shadow-none">
            {/* No « Gérer les utilisateurs » header: the page title already says it. */}
            <CardContent className="space-y-4 pt-4 md:pt-5 max-md:p-0">
              {/* PHONE — 48 px sticky search row; the rôle filter moves into
                  the « Filtres » sheet. */}
              {/* Direct children of the card body — a `position: sticky` row
                  only travels inside its own containing block. */}
              {isPhone && (
                <>
                  {/* Dashed « + Nouvel utilisateur » repeats the bar's « + » (design 571). */}
                  <PhoneCreateButton label={phoneCreateLabel} onClick={() => setPhoneCreateOpen(true)} className="md:hidden" />
                  <AppliedChips chips={appliedChips} onClearAll={() => clearFilter('role')} className="md:hidden" />
                </>
              )}

              {/* Filter toolbar — element-specs §2 (Polaris filters: labelled
                  search first, ≤ 3 promoted filters, applied filters as chips
                  + clear-all; NN/g: general → specific). No filled button. */}
              <div className="flex flex-wrap items-center gap-2 max-md:hidden">
                <div className="relative min-w-0 flex-1 basis-56" data-tour="usr-search">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" aria-hidden />
                  <Input
                    placeholder={t('Nom, prénom ou email')}
                    className="pl-9"
                    value={filters.search}
                    onChange={e => setFilters({ search: e.target.value })}
                    aria-label={t('Rechercher un utilisateur')}
                  />
                </div>
                <Select value={filters.role} onValueChange={value => setFilters({ role: value })}>
                  <SelectTrigger className="w-full sm:w-[200px]" aria-label={t('Filtrer par rôle')} data-tour="usr-filter-role">
                    <SelectValue placeholder={t('Filtrer par rôle')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Tous">{t('Tous les rôles')}</SelectItem>
                    {roleFilterLabels.map(label => <SelectItem key={label} value={label}>{t(label)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              {hasActiveFilters && (
                <div className="flex flex-wrap items-center gap-2 max-md:hidden">
                  {filters.role !== 'Tous' && (
                    <Badge variant="neutral" className="h-6 gap-1 pr-1">
                      {t('Rôle :')} {t(filters.role)}
                      <button
                        type="button"
                        onClick={() => clearFilter('role')}
                        className="rounded-full p-0.5 text-ink-3 hover:bg-surface-4 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        aria-label={t('Retirer le filtre rôle')}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  )}
                  {filters.search && (
                    <Badge variant="neutral" className="h-6 gap-1 pr-1">
                      {t('Recherche :')} {filters.search}
                      <button
                        type="button"
                        onClick={() => setFilters({ search: '' })}
                        className="rounded-full p-0.5 text-ink-3 hover:bg-surface-4 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        aria-label={t('Effacer la recherche')}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  )}
                  <Button variant="link" size="sm" className="h-6 px-1" onClick={clearAllFilters}>
                    {t('Effacer')}
                  </Button>
                </div>
              )}

              {/* Data table — element-specs §3 (Polaris: text left, headers
                  aligned with their data; NN/g: first column = human identifier,
                  hover highlight, 1–2 inline row actions; Carbon: sticky header,
                  skeleton instead of spinner). No numeric columns here. The
                  table sits in the card WITHOUT a second frame (§5): it bleeds
                  to the card edges under a hairline. */}
              {/* PHONE — the same rows as a `<ul>`: nom + rôle chip, then
                  zone · compagnies, then statut + email. */}
              {isPhone && (
                <div className="md:hidden">
                  {loading ? (
                    <RecordCardListSkeleton count={6} ariaLabel={t('Chargement des utilisateurs')} />
                  ) : filteredUsers.length === 0 ? (
                    <EmptyState
                      icon={<UserIcon />}
                      title={hasActiveFilters ? t('Aucun utilisateur pour ces filtres') : t('Aucun utilisateur')}
                      description={hasActiveFilters ? t('Effacez la recherche ou le filtre de rôle.') : t('« Nouvel utilisateur » crée le compte et son identifiant.')}
                      action={hasActiveFilters ? (
                        <Button variant="tonal" onClick={clearAllFilters}>{t('Réinitialiser les filtres')}</Button>
                      ) : (
                        <Button variant="tonal" onClick={() => setPhoneCreateOpen(true)}>{phoneCreateLabel}</Button>
                      )}
                      className="bg-transparent"
                    />
                  ) : (
                    // Cards (design 573–581): round initials · name · « rôle ·
                    // zone / compagnies » · Actif (success) / Inactif (danger) · ›.
                    <RecordCardList ariaLabel={t('Utilisateurs')}>
                      {filteredUsers.map((user: any) => {
                        const displayName = `${user.prenom || ''} ${user.nom || ''}`.trim() || t('Sans nom');
                        const statut = user.statut || 'Actif';
                        const compagnies: string[] = user.compagnies || [];
                        const compagniesLabel = compagnies.length === 0
                          ? t('Toutes les compagnies')
                          : compagnies.length <= 2
                            ? compagnies.map((c) => t(c)).join(', ')
                            : `${compagnies.length} ${t('compagnies')}`;
                        const where = user.role === 'Agent de Terrain' && user.zone ? user.zone : compagniesLabel;
                        return (
                          <PhoneAdminCard
                            key={user.id}
                            recordId={user.id}
                            round
                            name={displayName}
                            meta={[user.role ? t(user.role) : null, where].filter(Boolean).join(' · ')}
                            chip={{ label: t(statut), tone: statutVariant(statut) }}
                            href={`/utilisateurs/${user.id}`}
                            ariaLabel={`${displayName} — ${t(user.role || '')}`.trim()}
                          />
                        );
                      })}
                    </RecordCardList>
                  )}
                </div>
              )}

              {/* The list grows with the firm (owner 2026-10-15): the table scrolls
                  inside the card, its header pinned, instead of the whole page —
                  the same capped box as the Dossiers list. */}
              <div
                className="-mx-6 -mb-6 max-h-[calc((100dvh-300px)/var(--app-zoom))] overflow-auto border-t border-hairline max-md:hidden [&>div]:overflow-visible"
                data-tour="usr-table"
                data-testid="usr-table-scroll"
              >
                <Table regionLabel={t('Utilisateurs')}>
                  <TableHeader className="sticky top-0 z-10 bg-card">
                    <TableRow>
                      <TableHead className="pl-6">{t('Nom')}</TableHead>
                      {/* The « Mot de passe » column was removed 2026-09-02
                          (owner: "implement everything"): a scannable table of
                          plaintext passwords is a shoulder-surfing risk with no
                          list-page job — the masked value + toggle lives on the
                          user's detail page. */}
                      <TableHead>{t('Rôle')}</TableHead>
                      <TableHead>{t('Zone')}</TableHead>
                      <TableHead>{t('Compagnies')}</TableHead>
                      <TableHead>{t('Statut')}</TableHead>
                      <TableHead className="w-24 pr-6 text-right"><span className="sr-only">{t('Actions')}</span></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      Array.from({ length: 5 }).map((_, i) => (
                        <TableRow key={`sk-${i}`}>
                          <TableCell colSpan={6} className="p-0">
                            <SkeletonRow />
                          </TableCell>
                        </TableRow>
                      ))
                    ) : filteredUsers.length === 0 ? (
                      <TableRow key="empty-users" className="hover:bg-transparent">
                        <TableCell colSpan={6} className="p-0">
                          {/* Empty state — element-specs §12 (NN/g: state + reason
                              + one pathway; Polaris: one action, no-results variant
                              says which filter to clear). */}
                          <EmptyState
                            icon={<UserIcon />}
                            title={hasActiveFilters ? t('Aucun utilisateur ne correspond') : t('Ajouter le premier utilisateur')}
                            description={hasActiveFilters ? t('Effacez la recherche ou le filtre de rôle.') : t('« Nouvel utilisateur » crée le compte et son identifiant.')}
                            action={
                              hasActiveFilters ? (
                                <Button variant="tonal" onClick={clearAllFilters}>{t('Effacer les filtres')}</Button>
                              ) : (
                                <Button variant="tonal" onClick={() => form.setFocus('nom')}>{t('Remplir le formulaire')}</Button>
                              )
                            }
                            dashed={false}
                            className="bg-transparent py-10"
                          />
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredUsers.map((user: any) => {
                        const displayName = `${user.prenom || ''} ${user.nom || ''}`.trim() || t('Sans nom');
                        const statut = user.statut || 'Actif';
                        const compagnies: string[] = user.compagnies || [];
                        return (
                          <TableRow
                            key={user.id}
                            className="cursor-pointer"
                            onClick={() => router.push(`/utilisateurs/${user.id}`)}
                          >
                            <TableCell className="pl-6">
                              <span className="block truncate font-semibold text-ink">{displayName}</span>
                              {user.email && <span className="t-caption block truncate font-mono">{user.email}</span>}
                            </TableCell>
                            <TableCell>
                              {/* Chips — §11: neutral for informational categories (role). */}
                              {user.role ? <Badge variant="neutral">{t(user.role)}</Badge> : emptyCell}
                            </TableCell>
                            <TableCell>
                              {user.role === 'Agent de Terrain' && user.zone ? (
                                <span className="text-ink">{user.zone}</span>
                              ) : emptyCell}
                            </TableCell>
                            <TableCell className="whitespace-normal">
                              <div className="flex max-w-[260px] flex-wrap gap-1">
                                {compagnies.length === 0 ? (
                                  <span className="t-caption">{t('Toutes')}</span>
                                ) : compagnies.map((c: string, i: number) => (
                                  <Badge key={i} variant="neutral" title={c}>{t(c)}</Badge>
                                ))}
                              </div>
                            </TableCell>
                            <TableCell>
                              {/* Status pair with a text label — never colour alone (§11). */}
                              <Badge variant={statutVariant(statut)}>{t(statut)}</Badge>
                            </TableCell>
                            <TableCell className="pr-6 text-right" onClick={(e) => e.stopPropagation()}>
                              {/* Row actions — §3/§8: ≤ 2 inline `ghost` icon buttons
                                  with tooltips (Apple HIG toolbars: edit is one of the
                                  actions "not well-represented by symbols" → tooltip);
                                  Supprimer last. */}
                              <div className="flex items-center justify-end gap-1">
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-ink-3 hover:text-ink" asChild>
                                      <Link href={`/utilisateurs/${user.id}`} aria-label={`${t('Modifier')} ${displayName}`}>
                                        <Pencil className="h-4 w-4" />
                                      </Link>
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>{t('Modifier')}</TooltipContent>
                                </Tooltip>
                                {canDelete && (
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-ink-3 hover:text-destructive disabled:pointer-events-auto"
                                        disabled={isLastAdmin(user)}
                                        onClick={() => {
                                          if (isLastAdmin(user)) return;
                                          setDeleteTarget({
                                            id: user.id,
                                            nom: displayName === t('Sans nom') ? t('cet utilisateur') : displayName,
                                            self: user.id === profile?.uid,
                                          });
                                        }}
                                        aria-label={`${t('Supprimer')} ${displayName}`}
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                      {isLastAdmin(user) ? t('Impossible : dernier compte Admin') : t('Supprimer')}
                                    </TooltipContent>
                                  </Tooltip>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* PHONE — the rôle filter in a sheet (research §4). */}
      {isPhone && (
        <FilterSheet<typeof filterDefaults>
          open={phoneFiltersOpen}
          onOpenChange={setPhoneFiltersOpen}
          value={filters}
          defaults={{ ...filters, role: 'Tous' }}
          onApply={(next) => setFilters(() => next)}
          countFor={countUsersFor}
          noun={t('utilisateur')}
          nounPlural={t('utilisateurs')}
          isSet={(p) => p.role !== 'Tous'}
        >
          {(pending, set) => (
            <FilterSection label={t('Rôle')} set={pending.role !== 'Tous'}>
              <FilterSelect
                ariaLabel={t('Filtrer par rôle')}
                value={pending.role}
                onChange={(v) => set({ role: v })}
                options={[
                  { value: 'Tous', label: t('Tous les rôles') },
                  ...roleFilterLabels.map((label) => ({ value: label, label: t(label) })),
                ]}
              />
            </FilterSection>
          )}
        </FilterSheet>
      )}

      {/* Confirmation dialog — element-specs §13 (Material 3 dialogs: headline
          names the object, ≤ 2 actions, confirm closest to the edge). */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && !isDeleting && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('Supprimer')} « {deleteTarget?.nom} » ?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.self && (
                <span className="font-medium text-status-danger-fg">{t('Il s’agit de votre propre compte — vous perdrez immédiatement l’accès.')} </span>
              )}
              {t('Son compte, sa fiche et ses entrées dans les collections liées (agents / chiffreurs) seront retirés. Cette action est irréversible.')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>{t('Annuler')}</AlertDialogCancel>
            <AlertDialogAction
              className={buttonVariants({ variant: 'destructive' })}
              disabled={isDeleting}
              onClick={(e) => {
                e.preventDefault();
                if (deleteTarget) handleDelete(deleteTarget.id);
              }}
            >
              {isDeleting ? t('Suppression…') : t('Supprimer')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
