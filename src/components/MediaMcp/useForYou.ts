// media-mcp fork: data hooks for recommendations (see FORK.md)
import axios from 'axios';
import useSWR, { mutate } from 'swr';

export type ForYouStatus =
  | 'pending'
  | 'passed'
  | 'rejected'
  | 'added'
  | 'watched';
export type ForYouView = 'feed' | 'passed' | 'rejected' | 'watched';
export type ForYouDecision =
  | 'requested'
  | 'pass'
  | 'reject'
  | 'restore'
  | 'watched';

export interface ForYouItem {
  id: string;
  mediaType: 'movie' | 'tv';
  tmdbId: number;
  title: string;
  year?: number;
  releaseDate?: string;
  overview: string;
  genres: string[];
  rating?: number;
  reasons: string[];
  status: ForYouStatus;
  createdAt: string;
  passCount?: number;
  rejectReason?: string;
  watchedAt?: string;
  watchedBy?: 'plex' | 'manual';
  details?: { posterPath?: string };
  pipeline?: { stage: string; label: string; progress?: number } | null;
}

export interface ForYouFeed {
  view: ForYouView;
  counts: Record<ForYouStatus, number>;
  passCooldownDays: number;
  items: ForYouItem[];
}

export const useForYouEnabled = (): boolean | undefined => {
  const { data } = useSWR<{ enabled: boolean }>('/api/v1/media-mcp/status');
  return data?.enabled;
};

export const feedKey = (view: ForYouView) =>
  `/api/v1/media-mcp/foryou/feed?view=${view}`;

export const useForYouFeed = (view: ForYouView, enabled = true) =>
  useSWR<ForYouFeed>(enabled ? feedKey(view) : null, {
    refreshInterval: view === 'feed' ? 60_000 : 0,
  });

/** Apply a decision and refresh every view that might show the title. */
export async function decideForYou(id: string, decision: ForYouDecision) {
  await axios.post(`/api/v1/media-mcp/foryou/items/${id}/${decision}`);
  await Promise.all(
    (['feed', 'passed', 'rejected', 'watched'] as ForYouView[]).map((v) =>
      mutate(feedKey(v))
    )
  );
  await mutate(
    (key) =>
      typeof key === 'string' &&
      key.startsWith('/api/v1/media-mcp/foryou/titles')
  );
}

export async function findMoreForYou(): Promise<{
  new: number;
  back: number;
  pending: number;
}> {
  const res = await axios.post('/api/v1/media-mcp/foryou/generate');
  await mutate(feedKey('feed'));
  return res.data;
}
