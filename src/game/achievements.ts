export type MedalTier = 'bronce' | 'plata' | 'oro';

export type AchievementId =
  | 'primer_salto'
  | 'primer_dash'
  | 'acrobata_muro'
  | 'coleccionista_huesos'
  | 'velocista'
  | 'sin_rasguno'
  | 'veterano_experto'
  | 'explorador';

export interface AchievementDef {
  id: AchievementId;
  title: string;
  description: string;
  tier: MedalTier;
  tierLabel: string;
}

export interface AchievementProgress {
  unlocked: Partial<Record<AchievementId, number>>; // timestamp when unlocked
  counters: {
    jumps: number;
    wallJumps: number;
    dashes: number;
    levelsCleared: number;
  };
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'primer_salto',
    title: 'Primer Salto',
    description: 'Realiza tu primer salto de precisión en la aventura.',
    tier: 'bronce',
    tierLabel: 'Bronce',
  },
  {
    id: 'primer_dash',
    title: 'Impulso Aéreo',
    description: 'Ejecuta un dash en el aire por primera vez.',
    tier: 'bronce',
    tierLabel: 'Bronce',
  },
  {
    id: 'acrobata_muro',
    title: 'Acróbata de Muro',
    description: 'Acumula 3 saltos en pared escalando superficies verticales.',
    tier: 'plata',
    tierLabel: 'Plata',
  },
  {
    id: 'coleccionista_huesos',
    title: 'Coleccionista de Huesos',
    description: 'Recoge los 3 huesos dorados en un mismo nivel.',
    tier: 'plata',
    tierLabel: 'Plata',
  },
  {
    id: 'explorador',
    title: 'Explorador del Vecindario',
    description: 'Completa 3 niveles procedurales hasta la caseta roja.',
    tier: 'plata',
    tierLabel: 'Plata',
  },
  {
    id: 'velocista',
    title: 'Velocista',
    description: 'Completa un nivel en menos de 25 segundos.',
    tier: 'oro',
    tierLabel: 'Oro',
  },
  {
    id: 'sin_rasguno',
    title: 'Intocable',
    description: 'Supera un nivel completo sin perder ni una vida.',
    tier: 'oro',
    tierLabel: 'Oro',
  },
  {
    id: 'veterano_experto',
    title: 'Maestro de la Caseta',
    description: 'Completa un nivel en dificultad Experto.',
    tier: 'oro',
    tierLabel: 'Oro',
  },
];

const STORAGE_KEY = 'snoopy_pixel_jump_achievements_v1';

export function createEmptyAchievementProgress(): AchievementProgress {
  return {
    unlocked: {},
    counters: {
      jumps: 0,
      wallJumps: 0,
      dashes: 0,
      levelsCleared: 0,
    },
  };
}

export function loadAchievementProgress(): AchievementProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AchievementProgress>;
      return {
        unlocked: parsed.unlocked || {},
        counters: {
          jumps: parsed.counters?.jumps || 0,
          wallJumps: parsed.counters?.wallJumps || 0,
          dashes: parsed.counters?.dashes || 0,
          levelsCleared: parsed.counters?.levelsCleared || 0,
        },
      };
    }
  } catch {
    // Ignore storage read failure
  }
  return createEmptyAchievementProgress();
}

export function saveAchievementProgress(progress: AchievementProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage write failure
  }
}

export function getAchievementById(id: AchievementId): AchievementDef {
  return ACHIEVEMENTS.find((a) => a.id === id) || ACHIEVEMENTS[0];
}
