import type { PageTutorial } from '../types';

/**
 * Assignations au chiffrage — the Chiffreur's worklist. A chiffreur only sees
 * his own assignments; admins/gestionnaires see them all (plus the chiffreur
 * filter, which is auto-skipped for other roles by DOM presence).
 *
 * The queue is ONE list sorted by deadline (filter chips, no bands), so the
 * walkthrough explains the shape of the list before its filters: what the
 * chiffreur needs first is "what do I do next", not "how do I search".
 */
export const assignationsChiffrageTutorial: PageTutorial = {
  key: 'assignations-chiffrage',
  match: (p) => p === '/assignations-chiffrage',
  steps: [
    {
      title: 'Assignations au chiffrage',
      body:
        "Les dossiers à chiffrer : chaque chiffreur voit les siens.\nLa file est triée par échéance — le haut de l'écran est toujours ce qui presse le plus.",
    },
    {
      anchor: 'ach-band',
      title: 'Une seule liste, des filtres',
      body:
        "La file n'est plus découpée en blocs : une seule liste, la plus en retard en haut.\nCes boutons la filtrent — « En retard », « Aujourd'hui », « À venir » — et leur nombre dit combien de lignes chacun montre.",
      side: 'bottom',
      cursorAt: 'left',
    },
    {
      anchor: 'ach-delai',
      title: "L'échéance de 24 h",
      body:
        "Chaque ligne dit où elle en est (« En retard », « Aujourd'hui », « À venir ») puis le détail : depuis quand, ou avant quelle heure. Le délai se compte en heures ouvrées : les jours fériés et les week-ends ne comptent pas contre vous.",
      side: 'bottom',
    },
    {
      anchor: 'ach-scope',
      title: 'À traiter, ou tout',
      body:
        "« À traiter » masque les chiffrages déjà rendus. « Tous » les remontre, pour retrouver un dossier terminé.",
      side: 'bottom',
    },
    {
      anchor: 'ach-search',
      title: 'Retrouver une ligne',
      body: 'Une référence, un assuré, une plaque — la file se réduit à mesure que vous tapez.',
      side: 'bottom',
    },
    {
      // Presentational: opening the dropdown must NOT advance the tour —
      // the user explores the options, then clicks « Suivant » himself.
      anchor: 'ach-compagnie',
      title: 'Filtre compagnie',
      body: 'Cliquez pour filtrer par compagnie.',
      side: 'bottom',
    },
    {
      anchor: 'ach-chiffreur',
      title: 'Filtre chiffreur',
      body: 'Réservé aux responsables : la charge de chaque chiffreur.',
      side: 'bottom',
    },
    {
      anchor: 'ach-reforme',
      title: 'Filtre réforme',
      body:
        "Isoler les dossiers en réforme technique ou économique — ils ne se chiffrent pas comme les autres.",
      side: 'bottom',
    },
    {
      anchor: 'ach-dates',
      title: 'Filtre période',
      body: 'Affiche les assignations entre deux dates.',
      side: 'bottom',
    },
    {
      title: 'Traiter la file au clavier',
      body:
        "↑ ↓ (ou J et K) descendent la file, Espace ouvre l'aperçu de la ligne, Entrée ouvre le chiffrage, Échap referme.\nL'aperçu suit la ligne sélectionnée : vous pouvez juger dix dossiers d'affilée sans jamais changer de page.",
    },
    {
      anchor: 'ach-row',
      title: 'Votre dossier est arrivé',
      body:
        "L'assignation envoyée il y a un instant est déjà là, avec son délai de 24 h.\nCliquez sur la ligne pour ouvrir le chiffrage.",
      side: 'top',
      interact: 'click',
      chain: 'chiffrage-detail',
    },
  ],
  // Chains into the chiffrage detail — the closing pitch lives at the end
  // of the journey, back on the dossier.
  noClosing: true,
};
