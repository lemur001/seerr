// media-mcp fork: "Recommended for you" box on movie and series pages (see FORK.md)
import Button from '@app/components/Common/Button';
import { forYouMessages } from '@app/components/MediaMcp/ForYouCard';
import type {
  ForYouDecision,
  ForYouStatus,
} from '@app/components/MediaMcp/useForYou';
import {
  decideForYou,
  useForYouEnabled,
} from '@app/components/MediaMcp/useForYou';
import useToasts from '@app/hooks/useToasts';
import defineMessages from '@app/utils/defineMessages';
import { SparklesIcon } from '@heroicons/react/24/outline';
import { useState } from 'react';
import { useIntl } from 'react-intl';
import useSWR from 'swr';

const messages = defineMessages('components.MediaMcp.ForYouNote', {
  recommended: 'Recommended for you',
  passedNote: 'You passed on this for now.',
  rejectedNote: 'You marked this not interested.',
});

interface TitleState {
  id: string;
  status: ForYouStatus;
  reasons: string[];
}

const ForYouNote = ({
  mediaType,
  tmdbId,
}: {
  mediaType: 'movie' | 'tv';
  tmdbId: number;
}) => {
  const intl = useIntl();
  const enabled = useForYouEnabled();
  const id = `${mediaType === 'movie' ? 'm' : 't'}${tmdbId}`;
  const { data } = useSWR<{ items: TitleState[] }>(
    enabled ? `/api/v1/media-mcp/foryou/titles?ids=${id}` : null
  );
  const { addToast } = useToasts();
  const [busy, setBusy] = useState(false);
  const item = data?.items[0];
  if (!item || item.status === 'watched') return null;

  const act = async (decision: ForYouDecision) => {
    setBusy(true);
    try {
      await decideForYou(id, decision);
    } catch {
      addToast(intl.formatMessage(forYouMessages.error), {
        appearance: 'error',
        autoDismiss: true,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mb-6 rounded-lg border border-indigo-500/60 bg-indigo-950/40 p-4">
      <div className="flex items-center gap-2 font-semibold text-indigo-100">
        <SparklesIcon className="h-5 w-5" />
        {intl.formatMessage(messages.recommended)}
      </div>
      {item.status === 'passed' && (
        <p className="mt-1 text-sm text-gray-200">
          {intl.formatMessage(messages.passedNote)}
        </p>
      )}
      {item.status === 'rejected' && (
        <p className="mt-1 text-sm text-gray-200">
          {intl.formatMessage(messages.rejectedNote)}
        </p>
      )}
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-200">
        {item.reasons.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        {item.status === 'pending' && (
          <>
            <Button buttonSize="sm" disabled={busy} onClick={() => act('pass')}>
              {intl.formatMessage(forYouMessages.pass)}
            </Button>
            <Button
              buttonSize="sm"
              buttonType="danger"
              disabled={busy}
              onClick={() => act('reject')}
            >
              {intl.formatMessage(forYouMessages.notInterested)}
            </Button>
          </>
        )}
        {(item.status === 'passed' || item.status === 'rejected') && (
          <Button
            buttonSize="sm"
            disabled={busy}
            onClick={() => act('restore')}
          >
            {intl.formatMessage(forYouMessages.restore)}
          </Button>
        )}
      </div>
    </div>
  );
};

export default ForYouNote;
