// media-mcp fork: "For You" row at the top of Discover (see FORK.md)
import Button from '@app/components/Common/Button';
import ForYouCard from '@app/components/MediaMcp/ForYouCard';
import {
  findMoreForYou,
  useForYouEnabled,
  useForYouFeed,
} from '@app/components/MediaMcp/useForYou';
import Slider from '@app/components/Slider';
import useToasts from '@app/hooks/useToasts';
import defineMessages from '@app/utils/defineMessages';
import { ArrowRightCircleIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';
import { useState } from 'react';
import { useIntl } from 'react-intl';

export const sliderMessages = defineMessages(
  'components.MediaMcp.ForYouSlider',
  {
    forYou: 'For You',
    empty:
      'Nothing new right now. Find more to get recommendations based on what you watch in Plex.',
    findMore: 'Find more',
    finding: 'Looking…',
    found:
      '{count, plural, =0 {No new recommendations found} one {# new recommendation} other {# new recommendations}}',
    unreachable: 'Recommendations are unavailable right now.',
  }
);

const ForYouSlider = () => {
  const intl = useIntl();
  const enabled = useForYouEnabled();
  const { data, error } = useForYouFeed('feed', Boolean(enabled));
  const { addToast } = useToasts();
  const [finding, setFinding] = useState(false);

  if (!enabled) return null;

  const pending = (data?.items ?? []).filter((i) => i.status === 'pending');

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

  return (
    <>
      <div className="slider-header">
        <Link href="/foryou" className="slider-title min-w-0 pr-16">
          <span className="truncate">
            {intl.formatMessage(sliderMessages.forYou)}
          </span>
          <ArrowRightCircleIcon />
        </Link>
      </div>
      {error ? (
        <p className="mb-6 text-sm text-gray-300">
          {intl.formatMessage(sliderMessages.unreachable)}
        </p>
      ) : (
        <Slider
          sliderKey="media-mcp-for-you"
          isLoading={!data}
          isEmpty={Boolean(data) && pending.length === 0}
          emptyMessage={
            <div className="flex flex-col items-start gap-3 text-gray-300">
              <span>{intl.formatMessage(sliderMessages.empty)}</span>
              <Button
                buttonType="primary"
                buttonSize="sm"
                disabled={finding}
                onClick={findMore}
              >
                {intl.formatMessage(
                  finding ? sliderMessages.finding : sliderMessages.findMore
                )}
              </Button>
            </div>
          }
          items={pending.slice(0, 20).map((item) => (
            <ForYouCard key={item.id} item={item} />
          ))}
        />
      )}
    </>
  );
};

export default ForYouSlider;
