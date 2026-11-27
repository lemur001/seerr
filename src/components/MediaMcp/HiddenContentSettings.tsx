// media-mcp fork: per-user "Hide from Discover" settings (see FORK.md).
// Each user picks genres and keywords they never want to see; nothing is preset.
import Button from '@app/components/Common/Button';
import { GenreSelector, KeywordSelector } from '@app/components/Selector';
import useToasts from '@app/hooks/useToasts';
import globalMessages from '@app/i18n/globalMessages';
import defineMessages from '@app/utils/defineMessages';
import axios from 'axios';
import { useEffect, useState } from 'react';
import { useIntl } from 'react-intl';
import useSWR from 'swr';

const messages = defineMessages('components.MediaMcp.HiddenContentSettings', {
  title: 'Hide from Discover',
  description:
    'Movies and series in these genres or with these keywords are left out of your Discover rows. Only you are affected. Your Discover Language setting above also applies.',
  movieGenres: 'Movie genres',
  tvGenres: 'Series genres',
  keywords: 'Keywords',
  keywordsTip: 'For example, the keyword “anime”',
  saved: 'Discover filters saved.',
  failed: 'Something went wrong saving your Discover filters.',
});

interface Filters {
  hideMovieGenres: number[];
  hideTvGenres: number[];
  hideKeywords: number[];
}

const HiddenContentSettings = () => {
  const intl = useIntl();
  const { addToast } = useToasts();
  const { data, mutate } = useSWR<Filters>('/api/v1/media-mcp/filters');
  const [draft, setDraft] = useState<Filters>();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data && !draft) setDraft(data);
  }, [data, draft]);

  if (!draft) return null;

  const pick = (key: keyof Filters) => (value: unknown) =>
    setDraft((d) => ({
      ...(d as Filters),
      [key]: ((value as { value: number }[] | null) ?? []).map((v) => v.value),
    }));

  const save = async () => {
    setSaving(true);
    try {
      await mutate(
        (await axios.post<Filters>('/api/v1/media-mcp/filters', draft)).data,
        false
      );
      addToast(intl.formatMessage(messages.saved), {
        appearance: 'success',
        autoDismiss: true,
      });
    } catch {
      addToast(intl.formatMessage(messages.failed), {
        appearance: 'error',
        autoDismiss: true,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-10">
      <h3 className="heading">{intl.formatMessage(messages.title)}</h3>
      <p className="description">{intl.formatMessage(messages.description)}</p>
      <div className="section">
        <div className="form-row">
          <label className="text-label">
            {intl.formatMessage(messages.movieGenres)}
          </label>
          <div className="form-input-area">
            <div className="form-input-field">
              <GenreSelector
                type="movie"
                isMulti
                defaultValue={data?.hideMovieGenres.join(',')}
                onChange={pick('hideMovieGenres')}
              />
            </div>
          </div>
        </div>
        <div className="form-row">
          <label className="text-label">
            {intl.formatMessage(messages.tvGenres)}
          </label>
          <div className="form-input-area">
            <div className="form-input-field">
              <GenreSelector
                type="tv"
                isMulti
                defaultValue={data?.hideTvGenres.join(',')}
                onChange={pick('hideTvGenres')}
              />
            </div>
          </div>
        </div>
        <div className="form-row">
          <label className="text-label">
            {intl.formatMessage(messages.keywords)}
            <span className="label-tip">
              {intl.formatMessage(messages.keywordsTip)}
            </span>
          </label>
          <div className="form-input-area">
            <div className="form-input-field">
              <KeywordSelector
                isMulti
                defaultValue={data?.hideKeywords.join(',')}
                onChange={pick('hideKeywords')}
              />
            </div>
          </div>
        </div>
      </div>
      <div className="actions">
        <div className="flex justify-end">
          <Button buttonType="primary" disabled={saving} onClick={save}>
            {intl.formatMessage(
              saving ? globalMessages.saving : globalMessages.save
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default HiddenContentSettings;
