// media-mcp fork: the For You page, with Feed / Passed / Not interested / Watched tabs (see FORK.md)
import Button from '@app/components/Common/Button';
import Header from '@app/components/Common/Header';
import LoadingSpinner from '@app/components/Common/LoadingSpinner';
import PageTitle from '@app/components/Common/PageTitle';
import ForYouCard from '@app/components/MediaMcp/ForYouCard';
import { sliderMessages } from '@app/components/MediaMcp/ForYouSlider';
import type { ForYouView } from '@app/components/MediaMcp/useForYou';
import {
  findMoreForYou,
  useForYouEnabled,
  useForYouFeed,
} from '@app/components/MediaMcp/useForYou';
import useToasts from '@app/hooks/useToasts';
import defineMessages from '@app/utils/defineMessages';
import { useState } from 'react';
import { useIntl } from 'react-intl';

const messages = defineMessages('components.MediaMcp.ForYouPage', {
  subtext:
    'Picked from what you watch in Plex. Titles you already have are never shown.',
  feed: 'For You',
  passed: 'Passed',
  rejected: 'Not interested',
  watched: 'Watched',
  emptyFeed: 'Nothing waiting. Find more for new recommendations.',
  emptyPassed:
    'Nothing passed. Passed titles can come back after {days} days if they still fit.',
  emptyRejected: 'Nothing marked not interested.',
  emptyWatched:
    'Nothing watched yet. Added titles move here once Plex says you watched them.',
  disabled:
    'Recommendations are not set up on this server, or your account is not linked to Plex.',
});

const TABS: ForYouView[] = ['feed', 'passed', 'rejected', 'watched'];

const ForYouPage = () => {
  const intl = useIntl();
  const enabled = useForYouEnabled();
  const [view, setView] = useState<ForYouView>('feed');
  const { data, error } = useForYouFeed(view, Boolean(enabled));
  const { addToast } = useToasts();
  const [finding, setFinding] = useState(false);

  const findMore = async () => {
    setFinding(true);
    try {
      const res = await findMoreForYou();
      addToast(
        intl.formatMessage(sliderMessages.found, { count: res.new + res.back }),
        {
          appearance: 'success',
          autoDismiss: true,
        }
      );
    } catch {
      addToast(intl.formatMessage(sliderMessages.unreachable), {
        appearance: 'error',
        autoDismiss: true,
      });
    } finally {
      setFinding(false);
    }
  };

  const counts = data?.counts;
  const tabCount = (tab: ForYouView) =>
    !counts
      ? undefined
      : tab === 'feed'
        ? counts.pending + counts.added
        : counts[tab];

  return (
    <>
      <PageTitle title={intl.formatMessage(messages.feed)} />
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <Header subtext={intl.formatMessage(messages.subtext)}>
          {intl.formatMessage(messages.feed)}
        </Header>
        {enabled && (
          <Button
            buttonType="primary"
            disabled={finding}
            onClick={findMore}
            className="self-start lg:self-auto"
          >
            {intl.formatMessage(
              finding ? sliderMessages.finding : sliderMessages.findMore
            )}
          </Button>
        )}
      </div>

      {enabled === false && (
        <p className="mt-6 text-gray-300">
          {intl.formatMessage(messages.disabled)}
        </p>
      )}

      {enabled && (
        <>
          <div
            className="mb-6 mt-6 flex gap-2 overflow-x-auto border-b border-gray-700"
            role="tablist"
          >
            {TABS.map((tab) => (
              <button
                key={tab}
                role="tab"
                aria-selected={view === tab}
                onClick={() => setView(tab)}
                className={`whitespace-nowrap border-b-2 px-3 pb-3 text-sm font-semibold transition ${
                  view === tab
                    ? 'border-indigo-500 text-white'
                    : 'border-transparent text-gray-300 hover:text-white'
                }`}
              >
                {intl.formatMessage(messages[tab])}
                {tabCount(tab) ? (
                  <span className="ml-2 text-gray-400">{tabCount(tab)}</span>
                ) : null}
              </button>
            ))}
          </div>

          {!data && !error && <LoadingSpinner />}
          {error && (
            <p className="text-gray-300">
              {intl.formatMessage(sliderMessages.unreachable)}
            </p>
          )}
          {data && data.items.length === 0 && (
            <p className="text-gray-300">
              {intl.formatMessage(
                {
                  feed: messages.emptyFeed,
                  passed: messages.emptyPassed,
                  rejected: messages.emptyRejected,
                  watched: messages.emptyWatched,
                }[view],
                { days: data.passCooldownDays }
              )}
            </p>
          )}
          {data && data.items.length > 0 && (
            <ul className="cards-vertical">
              {data.items.map((item) => (
                <li key={item.id}>
                  <ForYouCard item={item} canExpand />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
};

export default ForYouPage;
