import type { PageTutorial } from '../types';

export const joursFeriesTutorial: PageTutorial = {
  key: 'jours-feries',
  match: (p) => p === '/jours-feries',
  steps: [
    {
      title: 'Jours fériés',
      body: 'Ces dates sont exclues du calcul des délais.',
    },
    {
      anchor: 'jf-add',
      title: 'Ajouter des dates',
      body: "Un jour du calendrier, une capture d'écran lue par l'IA, ou une liste de dates collée.",
      side: 'bottom',
    },
    {
      anchor: 'jf-list',
      title: 'La liste',
      body: 'Supprimez une date avec la corbeille en cas d’erreur.',
      side: 'top',
    },
  ],
};
