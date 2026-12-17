#!/usr/bin/env node
/*
 * Screenshot-harness seed: fills the LOCAL Firebase emulators (never a real
 * project) with realistic SL Auto data so the signed-in pages render populated.
 *
 *   node harness/seed.cjs            (emulators must be running, see README)
 *
 * Env (defaults match firebase.json + the README):
 *   HARNESS_PROJECT            demo-sl-auto
 *   FIRESTORE_EMULATOR_HOST    127.0.0.1:8080
 *   FIREBASE_AUTH_EMULATOR_HOST 127.0.0.1:9099
 *
 * The script WIPES the emulators' Firestore and Auth data first, so it can be
 * re-run at will. Field names follow the app's own writers (see the comments
 * next to each block); nothing here is read by the app at build time.
 *
 * Dates are relative to "today" (00:00 local + fixed hours) so dashboards,
 * agendas and "à traiter" counters look alive whatever day the harness runs;
 * all other values are deterministic.
 */
'use strict';

const PROJECT = process.env.HARNESS_PROJECT || 'demo-sl-auto';
process.env.FIRESTORE_EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
process.env.FIREBASE_AUTH_EMULATOR_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099';
process.env.GCLOUD_PROJECT = PROJECT;

if (!/^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST)) {
  console.error('Refusing to seed: FIRESTORE_EMULATOR_HOST must point at a local emulator.');
  process.exit(1);
}

const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, Timestamp } = require('firebase-admin/firestore');

const app = initializeApp({ projectId: PROJECT });
const auth = getAuth(app);
const db = getFirestore(app);

// ── Time helpers ────────────────────────────────────────────────────────────
const DAY = 86_400_000;
const today0 = new Date();
today0.setHours(0, 0, 0, 0);
/** Timestamp `d` days from today (negative = past) at `h`:`m`. */
const at = (d, h = 10, m = 0) => Timestamp.fromMillis(today0.getTime() + d * DAY + (h * 60 + m) * 60_000);

// ── Users (login = « nom » + password on /login) ────────────────────────────
// Shape: app/(app)/utilisateurs/client-page.tsx (create user) + login page
// (`password` non-empty, else /login shows the first-setup form).
const DOMAIN = 'sl-auto.app';
const emailOf = (nom) =>
  `${nom.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, '').trim().replace(/\s+/g, '.')}@${DOMAIN}`;

// Shared with shots.cjs: key = role key used in screenshot names.
const USERS = require('./accounts.json');
const U = Object.fromEntries(USERS.map((u) => [u.key, u]));

// ── Option lists (copy of lib/seed-options.ts ALL_DEFAULTS, + Rabat site) ───
// Seeded here with their `_seeds/{col}` lock so the client's first-load seeder
// stays idle and every run starts from the same lists.
const OPTIONS = {
  options_natures: ['Classique', 'Contradictoire 1er', 'Contradictoire 2ème', 'Arbitrage', 'Réforme', 'Collégiale', 'Forfait', 'Appréciation', 'EAD'],
  options_statuts: [
    'Création dossier', 'Planification programmée avant', 'Planification expertise avant',
    'Planification programmée en cours', 'Planification expertise en cours',
    'Planification programmée après', 'Planification expertise après', 'Chiffrage en cours',
    'Accord', "Proposition d'accord", '2ème accord', "2ème proposition d'accord",
    '3ème accord', "3ème proposition d'accord", 'Accord envoyé', 'Réforme',
  ],
  options_types_rdv: ['Avant', 'En cours', 'Après'],
  options_types_documents: ["Rapport d'expertise", 'Devis', 'Facture', 'Photos avant expertise', 'Photos après expertise', 'Photos au moment du sinistre', 'PV de constat', 'Carte grise', 'Permis de conduire', "Attestation d'assurance"],
  options_roles: ['Admin', 'Gestionnaire', 'Chiffreur', 'Agent de Terrain', 'Responsable des gestionnaires', 'Responsable des agents de terrain', 'Responsable des chiffreurs', 'Directeur des opérations', 'Directeur technique', 'Directeur'],
  options_types_dossier: ['Automobile', 'Incendie', 'Bris de machine', 'Responsabilité civile', 'Transport', 'Divers'],
  options_reparateur_types: ['Agréé', 'Normal'],
  options_rapport_types_pieces: ['ORG', 'ADP', 'REC', 'ORGs', 'ADPs', 'RECs', 'P.P', 'P.Ps', 'R.P', 'R.Ps'],
  options_rapport_operations: ['Echange', 'Réparation', 'Peinture'],
  options_mdo_types: ['Tolerie', 'Peinture', 'Mécanique', 'Electrique'],
  options_observations: ['Assuré injoignable', "Véhicule hors ville d'expertise", 'Assuré non disponible', 'Rendez-vous reporté', 'Numéro erroné', 'Assuré en retard', 'Sous réserve', 'Autre'],
  options_sites: ['Casablanca', 'Rabat', 'Fès'],
  options_zones: ['Casablanca', 'Rabat', 'Fès'],
};

// hooks/use-compagnies.ts: { label, nom, couleur, order, active, createdAt }
const COMPAGNIES = [
  { nom: 'Wafa Assurance', couleur: '#d97706' },
  { nom: 'RMA', couleur: '#1d4ed8' },
  { nom: 'Sanlam', couleur: '#0891b2' },
];

// ── Dossier material ────────────────────────────────────────────────────────
const CITIES = {
  Casablanca: ['12 Rue Ibnou Mounir, Maârif, Casablanca', '45 Boulevard Zerktouni, Casablanca', '8 Rue Abou Bakr Seddik, Hay Hassani, Casablanca', 'Résidence Al Andalous, Ain Sebaâ, Casablanca', '27 Avenue Hassan II, Casablanca'],
  Rabat: ['14 Avenue Fal Ould Oumeir, Agdal, Rabat', '3 Rue Oued Ziz, Hay Riad, Rabat', '56 Avenue Mohammed V, Rabat'],
  Fès: ['22 Avenue Hassan II, Ville Nouvelle, Fès', '9 Rue Ibn Khaldoun, Fès', 'Lotissement Narjiss, Route d’Immouzer, Fès'],
};
const AGENT_OF_CITY = { Casablanca: U.terrain, Rabat: U.terrain2, Fès: U.terrain3 };
const PEOPLE = [
  ['Mohammed', 'Benjelloun'], ['Fatima Zahra', 'El Idrissi'], ['Abdelkader', 'Lahlou'], ['Khadija', 'Sefrioui'],
  ['Hicham', 'Ouazzani'], ['Imane', 'Kettani'], ['Said', 'Benkirane'], ['Meryem', 'Squalli'], ['Anas', 'El Fassi'],
  ['Laila', 'Bennis'], ['Rachid', 'Tahiri'], ['Sanaa', 'Guessous'], ['Yassine', 'Cherkaoui'], ['Houda', 'Benabdallah'],
  ['Mustapha', 'Amrani'], ['Nawal', 'Belhaj'], ['Driss', 'Lamrani'], ['Zineb', 'Filali'], ['Adil', 'Sqalli'],
  ['Samira', 'Hajji'], ['Othmane', 'Berrada'], ['Ghita', 'Benmoussa'], ['Tarik', 'Zniber'], ['Asmae', 'Mernissi'], ['Jamal', 'Naciri'],
];
const VEHICULES = [
  ['Dacia', 'Logan', 'Diesel', '6'], ['Renault', 'Clio 4', 'Diesel', '6'], ['Peugeot', '208', 'Essence', '7'],
  ['Hyundai', 'Accent', 'Essence', '7'], ['Volkswagen', 'Golf 7', 'Diesel', '8'], ['Toyota', 'Corolla', 'Hybride', '8'],
  ['Kia', 'Picanto', 'Essence', '5'], ['Dacia', 'Duster', 'Diesel', '8'], ['Fiat', 'Tipo', 'Diesel', '7'],
  ['Citroën', 'C-Elysée', 'Diesel', '6'], ['Skoda', 'Octavia', 'Diesel', '8'], ['Mercedes', 'Classe C', 'Diesel', '11'],
];
const GARAGES = ['Garage Al Amal', 'Carrosserie Moderne Maârif', 'Auto Service Agdal', 'Garage Atlas Fès', 'Carrosserie Ennasr', 'Garage du Boulevard'];
const NATURES = ['Classique', 'Contradictoire 1er', 'Classique', 'Arbitrage', 'Classique', 'Collégiale', 'Contradictoire 2ème', 'Forfait'];

// 25 dossiers: every canonical status at least once, plus extra volume on the
// busy steps. `fin` = note d'honoraire in (finished dossier).
const PLAN = [
  { statut: 'Création dossier', age: 0 },
  { statut: 'Création dossier', age: 1 },
  { statut: 'Planification programmée avant', age: 2, rdv: 0 },
  { statut: 'Planification programmée avant', age: 3, rdv: 1 },
  { statut: 'Planification programmée avant', age: 3, rdv: 2 },
  { statut: 'Planification expertise avant', age: 6, rdv: -1 },
  { statut: 'Planification programmée en cours', age: 9, rdv: 0 },
  { statut: 'Planification expertise en cours', age: 12, rdv: -2 },
  { statut: 'Planification programmée après', age: 20, rdv: 3 },
  { statut: 'Planification expertise après', age: 24, rdv: -1 },
  { statut: 'Chiffrage en cours', age: 7 },
  { statut: 'Chiffrage en cours', age: 8 },
  { statut: 'Chiffrage en cours', age: 10 },
  { statut: 'Chiffrage en cours', age: 5 },
  { statut: 'Accord', age: 14 },
  { statut: 'Accord', age: 16 },
  { statut: "Proposition d'accord", age: 15 },
  { statut: '2ème accord', age: 21 },
  { statut: "2ème proposition d'accord", age: 19 },
  { statut: '3ème accord', age: 30 },
  { statut: "3ème proposition d'accord", age: 27 },
  { statut: 'Accord envoyé', age: 33 },
  { statut: 'Accord envoyé', age: 40, fin: true },
  { statut: 'Accord envoyé', age: 45, fin: true },
  { statut: 'Réforme', age: 26 },
];
const STEP = Object.fromEntries(OPTIONS.options_statuts.map((s, i) => [s, i]));
const MISSION_OF = (s) => (!s.startsWith('Planification') ? null : /avant/.test(s) ? 'Avant' : /en cours/.test(s) ? 'En cours' : /après/.test(s) ? 'Après' : null);

const pad = (n, w) => String(n).padStart(w, '0');

function buildDossier(i, p) {
  const [prenom, nom] = PEOPLE[i];
  const [marque, modele, energie, puissance] = VEHICULES[i % VEHICULES.length];
  const cityName = ['Casablanca', 'Casablanca', 'Rabat', 'Casablanca', 'Fès'][i % 5];
  const addrs = CITIES[cityName];
  const compagnie = COMPAGNIES[i % 3].nom;
  const plate = `${pad(10000 + ((i * 7919) % 89999), 5)}-${'ABDHWE'[i % 6]}-${[6, 1, 26, 33, 41, 7][i % 6]}`;
  const advPlate = `${pad(20000 + ((i * 3571) % 79999), 5)}-${'BADWHE'[i % 6]}-${[1, 6, 33, 26, 7, 41][i % 6]}`;
  const ref = `SL-2026-${pad(101 + i, 4)}`;
  const creator = i % 3 === 0 ? U.gestionnaire2 : U.gestionnaire;
  const step = STEP[p.statut];
  const created = at(-p.age, 9 + (i % 8), (i * 13) % 60);
  const d = {
    statut: p.statut,
    directorValidated: step >= STEP['Accord envoyé'] ? { by: U.directeur.nom, at: at(-p.age + 6, 16), role: 'Directeur' } : null,
    compagnie,
    nature: NATURES[i % NATURES.length],
    typeDossier: 'Automobile',
    refExpert: ref,
    refExpertKey: ref.toUpperCase().replace(/\s+/g, ''),
    matricule: plate,
    policeNumber: `${compagnie.slice(0, 3).toUpperCase()}-${pad(4400000 + i * 3137, 7)}`,
    referenceCompagnie: `SIN/${2026}/${pad(18000 + i * 211, 6)}`,
    repairerType: i % 2 ? 'Agréé' : 'Normal',
    garageName: GARAGES[i % GARAGES.length],
    expertRank: p.statut.startsWith('2ème') ? '2eme' : '1er',
    secondExpertName: '',
    secondExpertCompany: '',
    experts: {
      '1er': { nom: 'Cabinet SL Auto Expertise', telephone: '+212 522 25 14 80', email: '', compagnie },
      '2eme': { nom: '', telephone: '', email: '', compagnie: '' },
      arbitre: { nom: '', telephone: '', email: '', compagnie: '' },
    },
    assure: {
      nom, prenom,
      telephone: `+212 6${pad(10 + ((i * 37) % 89), 2)} ${pad((i * 53) % 100, 2)} ${pad((i * 71) % 100, 2)} ${pad((i * 97) % 100, 2)}`,
      whatsapp: `+212 6${pad(10 + ((i * 37) % 89), 2)} ${pad((i * 53) % 100, 2)} ${pad((i * 71) % 100, 2)} ${pad((i * 97) % 100, 2)}`,
      telephone2: i % 4 === 0 ? `+212 7${pad(10 + i, 2)} 44 12 ${pad(i * 3, 2)}` : '',
      email: `${prenom.split(' ')[0].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')}.${nom.toLowerCase().replace(/\s+/g, '')}@gmail.com`,
      adresse: addrs[i % addrs.length],
      cin: `${'BJWCDA'[i % 6]}${'KEHAB'[i % 5]}${pad(100000 + i * 4561, 6)}`,
    },
    vehicule: {
      marque, modele,
      immatriculation: plate,
      serie: `VF1${pad(i * 918273 % 9999999, 7)}LK${pad(i * 31, 4)}`,
      energie, puissance,
      mec: Timestamp.fromDate(new Date(2014 + (i % 10), (i * 5) % 12, 1 + (i % 27))),
      km: String(42000 + i * 7311),
    },
    partieAdverse: { assure: `${PEOPLE[(i + 7) % 25][0]} ${PEOPLE[(i + 7) % 25][1]}`, matricule: advPlate, marque: VEHICULES[(i + 4) % 12][0], police: `ADV-${pad(77000 + i, 6)}`, compagnie: COMPAGNIES[(i + 1) % 3].nom },
    adverseNom: `${PEOPLE[(i + 7) % 25][0]} ${PEOPLE[(i + 7) % 25][1]}`,
    adverseMatricule: advPlate,
    adverseCompagnie: COMPAGNIES[(i + 1) % 3].nom,
    intermediaireNom: i % 3 === 1 ? 'Agence Atlas Courtage' : '',
    intermediaireEmail: i % 3 === 1 ? 'contact@atlas-courtage.ma' : '',
    dateSinistre: at(-p.age - 3 - (i % 4), 18),
    dateRequete: at(-p.age, 9),
    createdAt: created,
    createdBy: creator.uid,
    createdByName: creator.nom,
    updatedAt: at(-Math.max(0, p.age - 2), 15),
    lastStatusChange: { status: p.statut, at: at(-Math.max(0, p.age - 3), 11), by: emailOf(creator.nom), byNom: creator.nom, details: `Statut changé en "${p.statut}"` },
  };
  // Milestones (lib/dossiers-data.ts Dossier type) in step order.
  if (step >= 1) d.dateMissionAgentTerrain = at(-p.age + 1, 10);
  if (step >= 2) { d.dateDemandeExpertiseAvant = at(-p.age + 1, 11); d.datePhotosAvant = at(-p.age + 2, 12); }
  if (step >= 4) { d.dateDemandeExpertiseEnCours = at(-p.age + 3, 11); d.datePhotosEnCours = at(-p.age + 4, 12); }
  if (step >= 6) { d.dateDemandeExpertiseApres = at(-p.age + 5, 11); d.datePhotosApres = at(-p.age + 6, 12); }
  if (step >= 7 && !MISSION_OF(p.statut)) d.dateChiffrage = at(-Math.max(0, p.age - 3), 14);
  if (step >= 8) d.firstAccordReachedAt = at(-Math.max(0, p.age - 5), 16);
  if (step >= 14) { d.dateFactureValide = at(-Math.max(0, p.age - 8), 10); d.authorFactureValide = U.gestionnaire.nom; d.dateRapportDepose = at(-Math.max(0, p.age - 9), 11); d.authorRapportDepose = U.directeur.nom; }
  if (p.fin) { d.dateNoteHonoraire = at(-Math.max(0, p.age - 12), 12); d.authorNoteHonoraire = U.directeur.nom; }
  return { id: `dossier-${pad(i + 1, 2)}`, data: d, city: cityName, ref, step, creator };
}

// ── Wipe + seed ─────────────────────────────────────────────────────────────
async function wipe() {
  const fs = `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`;
  const au = `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/emulator/v1/projects/${PROJECT}/accounts`;
  for (const url of [fs, au]) {
    const r = await fetch(url, { method: 'DELETE' });
    if (!r.ok) throw new Error(`Wipe failed (${r.status}) on ${url} — are the emulators running for project ${PROJECT}?`);
  }
}

async function main() {
  await wipe();
  const ops = []; // [ref, data]
  const set = (path, data) => ops.push([db.doc(path), data]);

  // Users + Auth accounts
  for (const u of USERS) {
    const email = emailOf(u.nom);
    await auth.createUser({ uid: u.uid, email, password: u.password, displayName: u.nom });
    set(`users/${u.uid}`, {
      nom: u.nom, nomLowercase: u.nom.toLowerCase(), prenom: '', email, password: u.password,
      role: u.role, compagnies: [], sites: [], zone: u.zone || '', statut: 'Actif',
      createdAt: at(-120), lastLogin: at(-1, 8, 30), currentSessionId: null, currentSessionSeenAt: null,
    });
  }
  // Directories the create-user flow fills (utilisateurs/client-page.tsx).
  const chiffreurDocId = {};
  for (const u of USERS.filter((x) => x.role === 'Chiffreur')) {
    chiffreurDocId[u.uid] = `chiffreur-${u.uid}`;
    set(`chiffreurs/chiffreur-${u.uid}`, { nom: u.nom, email: emailOf(u.nom), uid: u.uid, phone: '+212 661 20 30 40', active: true, createdAt: at(-120) });
  }
  USERS.filter((x) => x.role === 'Agent de Terrain').forEach((u, i) =>
    set(`options_agents/agent-${u.uid}`, { label: u.nom, zone: u.zone, order: i, active: true, createdAt: at(-120) }));

  // Options + compagnies, with their seed locks.
  for (const [col, labels] of Object.entries(OPTIONS)) {
    labels.forEach((label, i) => set(`${col}/${col.replace('options_', '')}-${pad(i, 2)}`, { label, order: i, active: true, createdAt: at(-200) }));
    set(`_seeds/${col}`, { seededAt: at(-200), reason: 'initial_seed' });
  }
  COMPAGNIES.forEach((c, i) => set(`compagnies/cie-${i + 1}`, { label: c.nom, nom: c.nom, couleur: c.couleur, order: i, active: true, createdAt: at(-200) }));
  set('_seeds/compagnies', { seededAt: at(-200), reason: 'initial_seed' });
  // Jours fériés (labels are YYYY-MM-DD; hooks/use-holidays.ts).
  const y = today0.getFullYear();
  [[`${y}-01-01`, 'Nouvel an'], [`${y}-01-11`, "Manifeste de l'indépendance"], [`${y}-05-01`, 'Fête du travail'], [`${y}-07-30`, 'Fête du trône'], [`${y}-08-14`, 'Oued Eddahab'], [`${y}-08-20`, 'Révolution du roi et du peuple'], [`${y}-08-21`, 'Fête de la jeunesse'], [`${y}-11-06`, 'Marche verte'], [`${y}-11-18`, "Fête de l'indépendance"]]
    .forEach(([label, nom], i) => set(`options_holidays/h-${i}`, { label, nom, order: i, active: true, createdAt: at(-200) }));

  // Dossiers + their subcollections.
  const dossiers = PLAN.map((p, i) => buildDossier(i, p));
  let chiffrageN = 0;
  let rappelN = 0;
  for (const [i, D] of dossiers.entries()) {
    const p = PLAN[i];
    const base = `dossiers/${D.id}`;
    const obsText = [
      'Assuré joint par téléphone, RDV confirmé.',
      'Véhicule immobilisé au garage, photos avant à prendre.',
      'Devis garage reçu, en attente du chiffrage.',
      'Assuré injoignable, deuxième appel prévu demain matin.',
      'Accord transmis à la compagnie pour validation.',
    ][i % 5];
    const obsAuthor = D.creator;
    D.data.lastObservation = { text: obsText, type: 'Général', author: obsAuthor.nom, authorRole: obsAuthor.role, at: at(-Math.max(0, p.age - 1), 15, 20), visibilityScope: 'all' };
    set(base, D.data);

    // observations (log-observation.ts)
    set(`${base}/observations/obs-1`, { text: obsText, type: 'Général', author: obsAuthor.nom, authorEmail: emailOf(obsAuthor.nom), authorRole: obsAuthor.role, source: 'dossiers', createdAt: at(-Math.max(0, p.age - 1), 15, 20), dossierId: D.id, visibilityScope: 'all' });
    if (D.step >= 1) set(`${base}/observations/obs-0`, { text: 'Mission confiée à l’agent de terrain.', type: 'Planification', author: obsAuthor.nom, authorEmail: emailOf(obsAuthor.nom), authorRole: obsAuthor.role, source: 'dossiers', createdAt: at(-p.age + 1, 10, 5), dossierId: D.id, visibilityScope: 'all' });

    // historique + workflow (log-historique.ts)
    const hist = [['Création du dossier', -p.age, 'creation']];
    if (D.step >= 1) hist.push(['Changement de statut : Planification programmée avant', -p.age + 1, 'statut']);
    if (D.step >= 7) hist.push(['Changement de statut : Chiffrage en cours', -Math.max(0, p.age - 3), 'statut']);
    if (D.step >= 8) hist.push([`Changement de statut : ${p.statut}`, -Math.max(0, p.age - 5), 'statut']);
    hist.forEach(([action, d, type], k) => {
      set(`${base}/historique/h-${k}`, { action, date: at(d, 9 + k, 10), user: emailOf(D.creator.nom), userNom: D.creator.nom, details: action, type });
      set(`${base}/workflow/w-${k}`, { action, date: at(d, 9 + k, 10), user: emailOf(D.creator.nom), userId: D.creator.uid, userNom: D.creator.nom, status: 'done', dossierRef: D.ref, details: action });
    });

    // planifications (modal-planification.tsx) — one per mission reached.
    const agent = AGENT_OF_CITY[D.city];
    const missions = [];
    if (D.step >= 1) missions.push('Avant');
    if (D.step >= 3) missions.push('En cours');
    if (D.step >= 5) missions.push('Après');
    missions.forEach((typeMission, k) => {
      const isCurrent = MISSION_OF(p.statut) === typeMission;
      const rdvDay = isCurrent ? p.rdv : -p.age + 1 + k * 2;
      const pl = {
        agentTerrain: agent.nom, agentTerrainUid: agent.uid, typeMission,
        dateRDV: at(rdvDay, 9 + ((i + k) % 8), (i * 15) % 60),
        zone: D.city, adresse: D.data.assure.adresse,
        observation: isCurrent ? 'Appeler l’assuré 30 min avant le passage.' : '',
        modifiedAt: at(-p.age + 1 + k, 10), modifiedBy: emailOf(D.creator.nom), modifiedByName: D.creator.nom,
        dossierNom: D.ref, assureNom: `${D.data.assure.prenom} ${D.data.assure.nom}`, compagnie: D.data.compagnie,
        expertRank: D.data.expertRank, dossierId: D.id,
        createdAt: at(-p.age + 1 + k, 10), active: true,
        createdBy: D.creator.uid, createdByName: D.creator.nom, createdByRole: 'Gestionnaire',
      };
      if (!isCurrent || /expertise/.test(p.statut)) pl.checkinAt = at(rdvDay, 10 + ((i + k) % 8), 5);
      set(`${base}/planifications/pl-${k}`, pl);
    });

    // chiffrages (lib/send-to-chiffrage.ts) — from the chiffrage step on.
    if (D.step >= 7 && !MISSION_OF(p.statut)) {
      const ch = i % 4 === 3 ? U.chiffreur2 : U.chiffreur;
      const done = D.step >= 8;
      const files = ['avant', 'avant', 'en_cours', 'apres'].slice(0, 2 + (i % 3)).map((category, k) => ({
        name: `photo-${category}-${k + 1}.jpg`, storagePath: `dossiers/${D.id}/photos/photo-${category}-${k + 1}.jpg`,
        type: 'photo', category, status: 'done', recognizedText: null, pdfUrl: null,
      }));
      const c = {
        dossierId: D.id, dossierNom: D.ref,
        assignedChiffreurId: chiffreurDocId[ch.uid], assignedChiffreurNom: ch.nom, assignedChiffreurEmail: emailOf(ch.nom), assignedChiffreurUid: ch.uid,
        files, status: done ? 'done' : 'pending',
        sentByUid: D.creator.uid, sentByEmail: emailOf(D.creator.nom), sentByNom: D.creator.nom,
        createdAt: at(-Math.max(0, p.age - 3), 14, i), updatedAt: at(-Math.max(0, p.age - 4), 9), assignedAt: at(-Math.max(0, p.age - 3), 14, i),
        completedAt: done ? at(-Math.max(0, p.age - 5), 16) : null,
        editableExtractionAttempted: true,
        structuredEditables: { 'Devis Garage': devisFor(D) },
      };
      chiffrageN += 1;
      set(`chiffrages/chiffrage-${pad(chiffrageN, 2)}`, c);
    }

    // rappels (dossiers/client-page.tsx) — to the gestionnaire and directeur.
    if (i % 3 === 1 && rappelN < 8) {
      const to = rappelN % 3 === 2 ? U.directeur : U.gestionnaire;
      const from = to === U.directeur ? U.gestionnaire : U.gestionnaire2;
      rappelN += 1;
      set(`rappels/rappel-${pad(rappelN, 2)}`, {
        batchId: `batch-${rappelN}`, recipientUid: to.uid, recipientNom: to.nom, senderUid: from.uid, senderNom: from.nom,
        dossierId: D.id, dossierRef: D.ref,
        observation: ['Merci de relancer l’assuré pour les photos.', 'Le garage attend la validation du devis.', null, 'Vérifier la police avant l’envoi de l’accord.'][rappelN % 4],
        createdAt: at(-(rappelN % 4), 8 + rappelN, 15), read: rappelN > 5,
      });
    }
  }

  // Commit in batches of 400.
  for (let k = 0; k < ops.length; k += 400) {
    const b = db.batch();
    for (const [ref, data] of ops.slice(k, k + 400)) b.set(ref, data);
    await b.commit();
  }
  console.log(`Seeded project ${PROJECT}: ${USERS.length} users, ${COMPAGNIES.length} compagnies, ${dossiers.length} dossiers, ${chiffrageN} chiffrages, ${rappelN} rappels (${ops.length} docs).`);
  console.log('Logins (nom / mot de passe):');
  for (const u of USERS) console.log(`  ${u.key.padEnd(14)} ${u.role.padEnd(17)} ${u.nom.padEnd(20)} ${u.password}`);
}

// lib/devis-schema.ts StructuredDevis
function devisFor(D) {
  const v = D.data.vehicule;
  const rows = [
    ['Remplacement', 'Pare-chocs avant', 'Originale', 1, 2450],
    ['Remplacement', 'Optique avant gauche', 'Adaptable', 1, 1380],
    ['Remplacement', 'Calandre', 'Originale', 1, 690],
    ['Réparation', 'Aile avant gauche', 'Originale', 1, 850],
    ['Remplacement', 'Support pare-chocs', 'Occasion', 2, 145],
    ['Réparation', 'Peinture élément (x3)', 'Originale', 3, 600],
    ['Réparation', "Main d'oeuvre tôlerie", 'Originale', null, 1200],
  ].map(([ref, designation, type, qte, puHT], k) => ({ id: `r${k + 1}`, ref, designation, type, tva: qte == null ? null : 20, qte, puHT, vetuste: type === 'Occasion' ? 30 : null }));
  return {
    header: {
      marque: v.marque, matricule: v.immatriculation, modele: v.modele, kilometrage: v.km, chassis: v.serie,
      expert: 'SL Auto Expertise', client: `${D.data.assure.prenom} ${D.data.assure.nom}`, adresse: D.data.assure.adresse,
      ice: '001524789000045', telephone: D.data.assure.telephone, assurances: D.data.compagnie,
      devisNumero: `DV-${D.ref.slice(-4)}`, dateDevis: new Date(today0.getTime() - 5 * DAY).toLocaleDateString('fr-FR'),
    },
    rows, versions: [], scanSources: [],
  };
}

main().then(() => process.exit(0), (err) => { console.error(err); process.exit(1); });
