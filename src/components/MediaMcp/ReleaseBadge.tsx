// media-mcp fork: "In theaters" / "Coming soon" badges (see FORK.md)
import { useUser } from '@app/hooks/useUser';
import defineMessages from '@app/utils/defineMessages';
import { MediaStatus } from '@server/constants/media';
import type { MovieDetails } from '@server/models/Movie';
import { useInView } from 'react-intersection-observer';
import { useIntl } from 'react-intl';
import useSWR from 'swr';

const messages = defineMessages('components.MediaMcp.ReleaseBadge', {
  inTheaters: 'In theaters',
  inTheatersDigital: 'In theaters · digital {date}',
  comingSoon: 'Coming {date}',
});

// TMDB release types
const THEATRICAL = [2, 3];
const HOME = [4, 5]; // digital, physical

export type ReleaseState =
  | { kind: 'theaters'; homeDate?: string }
  | { kind: 'soon'; date: string }
  | undefined;

/** Where a movie is in its release, for one country. */
export function releaseState(
  details: Pick<MovieDetails, 'releases' | 'releaseDate'>,
  region: string,
  today = new Date()
): ReleaseState {
  const now = today.getTime();
  const results = details.releases?.results ?? [];
  const local =
    results.find((r) => r.iso_3166_1 === region) ??
    results.find((r) => r.iso_3166_1 === 'US');
  const dates = (local?.release_dates ?? []).map((d) => ({
    type: d.type,
    time: Date.parse(d.release_date),
    date: d.release_date.slice(0, 10),
  }));
  const homeReleased = dates.some(
    (d) => HOME.includes(d.type) && d.time <= now
  );
  const theatrical = dates.filter((d) => THEATRICAL.includes(d.type));
  if (!homeReleased && theatrical.some((d) => d.time <= now)) {
    const nextHome = dates
      .filter((d) => HOME.includes(d.type) && d.time > now)
      .sort((a, b) => a.time - b.time)[0];
    return { kind: 'theaters', homeDate: nextHome?.date };
  }
  const released = dates.some((d) => d.time <= now);
  const first = dates.sort((a, b) => a.time - b.time)[0];
  if (!released && first) return { kind: 'soon', date: first.date };
  if (
    !dates.length &&
    details.releaseDate &&
    Date.parse(details.releaseDate) > now
  ) {
    return { kind: 'soon', date: details.releaseDate.slice(0, 10) };
  }
  return undefined;
}

export const ReleaseBadgePill = ({ state }: { state: ReleaseState }) => {
  const intl = useIntl();
  if (!state) return null;
  const fmt = (d: string) =>
    intl.formatDate(d, { month: 'short', day: 'numeric', timeZone: 'UTC' });
  const text =
    state.kind === 'theaters'
      ? state.homeDate
        ? intl.formatMessage(messages.inTheatersDigital, {
            date: fmt(state.homeDate),
          })
        : intl.formatMessage(messages.inTheaters)
      : intl.formatMessage(messages.comingSoon, { date: fmt(state.date) });
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold shadow-md ${
        state.kind === 'theaters'
          ? 'border-amber-500 bg-amber-600/90 text-white'
          : 'border-gray-500 bg-gray-800/90 text-gray-100'
      }`}
    >
      {text}
    </span>
  );
};

/** Card badge: looks up release dates only for recent or upcoming movies not already owned. */
const ReleaseBadge = ({
  tmdbId,
  mediaType,
  releaseDate,
  status,
}: {
  tmdbId: number;
  mediaType: string;
  releaseDate?: string;
  status?: MediaStatus;
}) => {
  const { user } = useUser();
  const { ref, inView } = useInView({ triggerOnce: true });
  const time = releaseDate ? Date.parse(releaseDate) : NaN;
  const recent =
    !Number.isNaN(time) && time > Date.now() - 200 * 24 * 3600 * 1000;
  const owned =
    status === MediaStatus.AVAILABLE ||
    status === MediaStatus.PARTIALLY_AVAILABLE;
  const wanted = mediaType === 'movie' && recent && !owned;
  const { data } = useSWR<MovieDetails>(
    wanted && inView ? `/api/v1/movie/${tmdbId}` : null
  );
  const region =
    user?.settings?.streamingRegion && user.settings.streamingRegion !== 'all'
      ? user.settings.streamingRegion
      : 'US';
  return (
    <span ref={ref}>
      {data && <ReleaseBadgePill state={releaseState(data, region)} />}
    </span>
  );
};

export default ReleaseBadge;
