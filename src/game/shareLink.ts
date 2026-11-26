import { CharacterId, Difficulty } from './types';

const VALID_CHARS: CharacterId[] = ['snoopy', 'woodstock', 'charlie', 'linus'];
const VALID_DIFFS: Difficulty[] = ['normal', 'dificil', 'experto'];

export interface SharedLaunchParams {
  seed?: string;
  levelNumber?: number;
  difficulty?: Difficulty;
  characterId?: CharacterId;
  autoPlay: boolean;
}

export function parseShareParamsFromUrl(): SharedLaunchParams {
  if (typeof window === 'undefined') return { autoPlay: false };
  const params = new URLSearchParams(window.location.search);

  const rawSeed = params.get('seed')?.trim().toUpperCase().slice(0, 18);
  const rawLevel = Number(params.get('level'));
  const rawDiff = params.get('diff') as Difficulty | null;
  const rawChar = params.get('char') as CharacterId | null;
  const playFlag = params.get('play');

  return {
    seed: rawSeed || undefined,
    levelNumber:
      Number.isFinite(rawLevel) && rawLevel >= 1 && rawLevel <= 99
        ? Math.floor(rawLevel)
        : undefined,
    difficulty: rawDiff && VALID_DIFFS.includes(rawDiff) ? rawDiff : undefined,
    characterId: rawChar && VALID_CHARS.includes(rawChar) ? rawChar : undefined,
    autoPlay: playFlag === '1' || playFlag === 'true' || Boolean(rawSeed),
  };
}

export function buildPlayableShareUrl(options: {
  seed: string;
  levelNumber: number;
  difficulty: Difficulty;
  characterId: CharacterId;
}): string {
  const origin =
    typeof window !== 'undefined'
      ? window.location.origin.includes('ais-dev-')
        ? window.location.origin.replace('ais-dev-', 'ais-pre-')
        : window.location.origin
      : 'https://ais-pre-lu5i7bvmjzuxfjtlv2pf7t-170296711559.us-east1.run.app';

  const url = new URL(origin);
  url.searchParams.set('seed', options.seed.trim().toUpperCase());
  url.searchParams.set('level', String(options.levelNumber));
  url.searchParams.set('diff', options.difficulty);
  url.searchParams.set('char', options.characterId);
  url.searchParams.set('play', '1');
  return url.toString();
}

export async function copyTextWithFallback(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback to execCommand below when iframe blocks Clipboard API
    }
  }

  if (typeof document !== 'undefined') {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.left = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  }

  return false;
}
