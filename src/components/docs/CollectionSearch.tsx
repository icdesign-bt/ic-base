import { useNavigate } from 'react-router-dom';
import { Button, Icon, IconButton } from 'ic-kit';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import {
  COLLECTION_SEARCH_META,
  type CollectionSearchScope,
} from '@/lib/collectionSearch';
import { useApp } from '@/state/AppContext';

type Props = {
  scope: CollectionSearchScope;
};

/** Кнопка «Поиск» → полноэкранный /search?scope=… (как в папках). */
export function CollectionSearch({ scope }: Props) {
  const navigate = useNavigate();
  const iconOnly = useMediaQuery('(max-width: 720px)');
  const { getFolderSearchDraft } = useApp();
  const meta = COLLECTION_SEARCH_META[scope];

  function openSearch() {
    const saved = getFolderSearchDraft(meta.draftKey);
    navigate(
      `/search?q=${encodeURIComponent(saved)}&scope=${encodeURIComponent(scope)}`,
    );
  }

  if (iconOnly) {
    return (
      <IconButton
        className="kb-folder-toolbar__icon-btn"
        aria-label={`Поиск в «${meta.label}»`}
        size="md"
        color="primary"
        variant="outlined"
        icon={<Icon path="System Devices/MagnifyingGlass" size={18} weight="regular" />}
        onClick={openSearch}
      />
    );
  }

  return (
    <Button
      className="kb-folder-toolbar__btn"
      size="md"
      color="primary"
      variant="outlined"
      startIcon={<Icon path="System Devices/MagnifyingGlass" size={18} weight="regular" />}
      onClick={openSearch}
    >
      <span className="kb-folder-toolbar__label">Поиск</span>
    </Button>
  );
}
