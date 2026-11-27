/**
 * media-mcp fork additions (see FORK.md).
 *
 * - Per-user Discover filters: genres and keywords a user never wants to see.
 *   Kept in <config>/media-mcp.json, outside Seerr's database and settings.json,
 *   so stock Seerr can run on the same config directory unchanged.
 * - A client for the media-mcp recommendation API (MEDIA_MCP_URL and
 *   MEDIA_MCP_API_KEY in the environment).
 */
import logger from '@server/logger';
import axios from 'axios';
import fs from 'fs/promises';
import path from 'path';

const CONFIG_DIR = process.env.CONFIG_DIRECTORY
  ? process.env.CONFIG_DIRECTORY
  : path.join(__dirname, '../../config');
const FILTERS_PATH = path.join(CONFIG_DIR, 'media-mcp.json');

export interface UserDiscoverFilters {
  hideMovieGenres: number[];
  hideTvGenres: number[];
  hideKeywords: number[];
}

interface FiltersFile {
  users: Record<string, UserDiscoverFilters>;
}

const EMPTY: UserDiscoverFilters = {
  hideMovieGenres: [],
  hideTvGenres: [],
  hideKeywords: [],
};

let cache: FiltersFile | undefined;

async function load(): Promise<FiltersFile> {
  if (cache) return cache;
  try {
    const parsed = JSON.parse(await fs.readFile(FILTERS_PATH, 'utf-8'));
    cache = { users: parsed?.users ?? {} };
  } catch {
    cache = { users: {} };
  }
  return cache;
}

/** Synchronous view for code paths that build TMDB clients; loaded at startup. */
export function getUserFiltersSync(userId?: number): UserDiscoverFilters {
  if (!userId || !cache) return EMPTY;
  return cache.users[String(userId)] ?? EMPTY;
}

export async function getUserFilters(
  userId: number
): Promise<UserDiscoverFilters> {
  return (await load()).users[String(userId)] ?? EMPTY;
}

const ids = (value: unknown): number[] =>
  Array.isArray(value)
    ? [
        ...new Set(
          value.map(Number).filter((n) => Number.isSafeInteger(n) && n > 0)
        ),
      ].slice(0, 200)
    : [];

export async function setUserFilters(
  userId: number,
  filters: Partial<UserDiscoverFilters>
): Promise<UserDiscoverFilters> {
  const file = await load();
  const next: UserDiscoverFilters = {
    hideMovieGenres: ids(filters.hideMovieGenres),
    hideTvGenres: ids(filters.hideTvGenres),
    hideKeywords: ids(filters.hideKeywords),
  };
  file.users[String(userId)] = next;
  const tmp = FILTERS_PATH + '.tmp';
  await fs.writeFile(tmp, JSON.stringify(file, null, 2));
  await fs.rename(tmp, FILTERS_PATH);
  return next;
}

export async function initMediaMcp(): Promise<void> {
  await load();
  if (isMediaMcpConfigured()) {
    logger.info('media-mcp recommendations enabled', { label: 'media-mcp' });
  }
}

/** Results that a user's hidden genres or language setting rule out. */
export function isHiddenForUser(
  result: {
    genre_ids?: number[];
    original_language?: string;
    media_type?: string;
  },
  filters: UserDiscoverFilters,
  originalLanguage?: string,
  mediaType?: 'movie' | 'tv'
): boolean {
  const type = (result.media_type as 'movie' | 'tv' | undefined) ?? mediaType;
  const hidden =
    type === 'tv'
      ? filters.hideTvGenres
      : type === 'movie'
        ? filters.hideMovieGenres
        : [];
  if (hidden.length && result.genre_ids?.some((g) => hidden.includes(g))) {
    return true;
  }
  if (
    originalLanguage &&
    originalLanguage !== 'all' &&
    result.original_language &&
    (type === 'movie' || type === 'tv')
  ) {
    const allowed = originalLanguage.split('|');
    if (!allowed.includes(result.original_language)) return true;
  }
  return false;
}

export function isMediaMcpConfigured(): boolean {
  return Boolean(process.env.MEDIA_MCP_URL && process.env.MEDIA_MCP_API_KEY);
}

export const mediaMcpApi = () =>
  axios.create({
    baseURL: (process.env.MEDIA_MCP_URL ?? '').replace(/\/+$/, '') + '/v1',
    headers: { Authorization: `Bearer ${process.env.MEDIA_MCP_API_KEY}` },
    timeout: 120_000,
    validateStatus: () => true,
  });
