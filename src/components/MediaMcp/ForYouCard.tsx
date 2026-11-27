// media-mcp fork: a Seerr title card with the reason it was picked and
// Pass / Not interested buttons underneath (see FORK.md)
import Button from '@app/components/Common/Button';
import type {
  ForYouDecision,
  ForYouItem,
} from '@app/components/MediaMcp/useForYou';
import { decideForYou } from '@app/components/MediaMcp/useForYou';
import TitleCard from '@app/components/TitleCard';
import useToasts from '@app/hooks/useToasts';
import defineMessages from '@app/utils/defineMessages';
import { MediaStatus } from '@server/constants/media';
import { useState } from 'react';
import { useIntl } from 'react-intl';

export const forYouMessages = defineMessages('components.MediaMcp.ForYou', {
  pass: 'Pass',
  notInterested: 'Not interested',
  restore: 'Back to For You',
  markWatched: 'Mark watched',
  added: 'Added',
  passed: 'Passed{count, plural, =0 {} =1 {} other { {count} times}}',
  rejected: 'Not interested',
  watched: 'Watched',
  passedToast: 'Passed on <strong>{title}</strong>. It may come back later.',
  rejectedToast: '<strong>{title}</strong> will not be recommended again.',
  restoredToast: '<strong>{title}</strong> is back in For You.',
  watchedToast: '<strong>{title}</strong> marked watched.',
  undo: 'Undo',
  error: 'Something went wrong. Please try again.',
});

const ForYouCard = ({
  item,
  canExpand = false,
  showReason = true,
}: {
  item: ForYouItem;
  canExpand?: boolean;
  showReason?: boolean;
}) => {
  const intl = useIntl();
  const { addToast } = useToasts();
  const [busy, setBusy] = useState(false);

  const act = async (decision: ForYouDecision) => {
    setBusy(true);
    try {
      await decideForYou(item.id, decision);
      const message = {
        pass: forYouMessages.passedToast,
        reject: forYouMessages.rejectedToast,
        restore: forYouMessages.restoredToast,
        watched: forYouMessages.watchedToast,
        requested: forYouMessages.restoredToast,
      }[decision];
      addToast(
        <span>
          {intl.formatMessage(message, {
            title: item.title,
            strong: (msg: React.ReactNode) => <strong>{msg}</strong>,
          })}
        </span>,
        { appearance: 'success', autoDismiss: true }
      );
    } catch {
      addToast(intl.formatMessage(forYouMessages.error), {
        appearance: 'error',
        autoDismiss: true,
      });
    } finally {
      setBusy(false);
    }
  };

  const p = item.pipeline;
  return (
    <div className={canExpand ? 'w-full' : 'w-36 sm:w-36 md:w-44'}>
      <TitleCard
        id={item.tmdbId}
        image={item.details?.posterPath}
        summary={item.overview}
        year={item.releaseDate}
        title={item.title}
        userScore={item.rating}
        mediaType={item.mediaType}
        status={item.status === 'added' ? MediaStatus.PROCESSING : undefined}
        canExpand={canExpand}
      />
      <div className="mt-2 space-y-2">
        {item.status === 'added' && p && (
          <div className="rounded-md border border-green-700 bg-green-900/40 px-2 py-1 text-xs font-semibold text-green-100">
            {intl.formatMessage(forYouMessages.added)} · {p.label}
            {p.progress != null && ` · ${p.progress}%`}
            {p.progress != null && (
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-green-950">
                <div
                  className="h-full bg-green-400"
                  style={{
                    width: `${Math.max(2, Math.min(100, p.progress))}%`,
                  }}
                />
              </div>
            )}
          </div>
        )}
        {showReason && item.reasons[0] && (
          <p
            className="line-clamp-3 text-xs leading-snug text-gray-300"
            title={item.reasons.join('\n')}
          >
            {item.reasons[0]}
          </p>
        )}
        <div className="flex flex-wrap gap-1">
          {item.status === 'pending' && (
            <>
              <Button
                buttonSize="sm"
                buttonType="default"
                disabled={busy}
                onClick={() => act('pass')}
                className="flex-1"
              >
                {intl.formatMessage(forYouMessages.pass)}
              </Button>
              <Button
                buttonSize="sm"
                buttonType="danger"
                disabled={busy}
                onClick={() => act('reject')}
                className="flex-1"
              >
                {intl.formatMessage(forYouMessages.notInterested)}
              </Button>
            </>
          )}
          {(item.status === 'passed' || item.status === 'rejected') && (
            <Button
              buttonSize="sm"
              buttonType="default"
              disabled={busy}
              onClick={() => act('restore')}
              className="flex-1"
            >
              {intl.formatMessage(forYouMessages.restore)}
            </Button>
          )}
          {item.status === 'added' && (
            <Button
              buttonSize="sm"
              buttonType="default"
              disabled={busy}
              onClick={() => act('watched')}
              className="flex-1"
            >
              {intl.formatMessage(forYouMessages.markWatched)}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForYouCard;
