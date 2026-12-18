import type { PageTutorial } from '../types';

/**
 * Field-agent mission list (mobile-first). One step list serves both the
 * mobile card layout and the desktop table — absent anchors are auto-skipped.
 * Only the tab switch is hands-on: GPS toggle, plate scan, route and cards
 * all trigger permissions, camera or navigation.
 */
export const assignationsAtgTutorial: PageTutorial = {
  key: 'assignations-atg',
  match: (p) => p === '/assignations-atg',
  steps: [
    {
      title: 'Mes missions terrain',
      body:
        "La page de l'agent de terrain : ses rendez-vous photos — Avant, En cours et Après réparation — groupés par échéance, avec l'itinéraire du jour.\nTout ce que l'agent capture ici part en direct dans le dossier, côté bureau.",
    },
    {
      anchor: 'atg-phone-toggle',
      title: 'La vue téléphone',
      body:
        "Cette page est pensée mobile : l'agent la vit sur son téléphone.\nCliquez sur « Vue téléphone » pour voir son interface EXACTE, cadrée comme un téléphone.",
      side: 'bottom',
      // until (not click): the swap can also have happened a beat earlier
      // (e.g. during the intro) — advance as soon as the phone frame is on.
      interact: 'until',
      until: () => !!document.querySelector('[data-tour="atg-desktop-toggle"]'),
    },
    {
      anchor: 'atg-desktop-toggle',
      title: "Ce que voit l'agent",
      body:
        "Vous êtes dans l'écran réel de l'agent : onglets, missions, itinéraire — à l'identique.\nCliquez sur « Vue bureau » pour continuer la visite en grand.",
      side: 'bottom',
      dynamic: true,
      // Only meaningful when the desktop toggle exists (i.e. NOT already on
      // a real phone, where there is nothing to switch back to).
      onlyIf: () => !!document.querySelector('[data-tour="atg-phone-toggle"]'),
      interact: 'click',
    },
    {
      anchor: 'atg-triage',
      title: 'Le résumé, en haut',
      body:
        "« En retard », « Aujourd'hui », « À venir » : la charge de la journée en une ligne.\nCe sont des filtres — cliquez sur l'un d'eux et la liste ne montre plus que ces missions ; « Toutes » la remet en entier.",
      side: 'bottom',
      dynamic: true,
      cursorAt: 'left',
    },
    {
      anchor: 'atg-gps',
      title: 'Partage de position',
      body:
        "Activez-le pour recevoir les missions proches de vous — et pour que le dispatcher voie où en est la tournée.",
      side: 'bottom',
    },
    {
      anchor: 'atg-scan',
      title: 'Scanner une plaque',
      body:
        "Devant le véhicule, l'agent photographie la plaque : l'app reconnaît l'immatriculation et ouvre directement la bonne mission.\nPlus de recherche dans la liste, gants aux mains.",
      side: 'bottom',
      dynamic: true,
    },
    {
      // Presentational: switching tabs must NOT advance the tour — the
      // user explores, then clicks « Suivant » himself.
      anchor: 'atg-tabs',
      title: 'Types de mission',
      body: 'Touchez un onglet : Avant, En cours ou Après.',
      side: 'bottom',
    },
    {
      anchor: 'atg-filters',
      title: 'Filtres',
      body: 'Cherchez par nom, adresse ou immatriculation.',
      side: 'bottom',
    },
    // Everything below depends on the missions DATA — dynamic keeps the
    // steps when the tour starts before Firestore has delivered the list
    // (they resolve to their real anchors by the time the user gets there).
    {
      anchor: 'atg-groups',
      title: 'Une seule liste',
      body:
        "Les missions en retard d'abord, puis celles du jour, puis les suivantes.\nChaque mission porte son échéance : « En retard · depuis 2 j », « Aujourd'hui · RDV 11:30 », « À venir · demain 09:00 ».",
      side: 'top',
      dynamic: true,
    },
    {
      anchor: 'atg-lens',
      title: 'Liste ou carte',
      body:
        "La même tournée en carte : les missions du jour placées géographiquement, et la position en direct des agents sur le terrain.\nPratique pour décider qui prend quoi.",
      side: 'bottom',
      dynamic: true,
    },
    {
      anchor: 'atg-route',
      title: 'Itinéraire',
      body: "Ouvre Google Maps avec les adresses des missions affichées, dans l'ordre — filtrez sur « Aujourd'hui » pour la tournée du jour.",
      side: 'bottom',
      dynamic: true,
    },
    {
      anchor: 'atg-row',
      title: 'Votre mission est déjà là',
      body: 'La planification créée il y a un instant est arrivée en direct.\nCliquez dessus pour l’ouvrir.',
      side: 'top',
      dynamic: true,
      interact: 'click',
      chain: 'atg-detail',
    },
  ],
  // Chains into the mission detail — the closing pitch lives at the end of
  // the journey, back on the dossier.
  noClosing: true,
};
