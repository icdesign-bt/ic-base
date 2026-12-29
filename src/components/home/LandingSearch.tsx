import { useEffect, useMemo, useState } from 'react';
import { FrequentPreview } from '@/components/home/FrequentPreview';
import { KbSearchBar } from '@/components/home/KbSearchBar';
import { ProductPreview } from '@/components/home/ProductPreview';
import {
  folderStatsForRole,
  frequentItemsForRole,
  getDocument,
  type FrequentEntry,
} from '@/lib/corpus';
import { ICPASS_PRODUCTS } from '@/mocks/icpass';
import { useApp } from '@/state/AppContext';

/** Поиск на лендинге. */
export function LandingSearch() {
  return (
    <div className="kb-landing-search-wrap">
      <KbSearchBar />
    </div>
  );
}

type LandingTab = 'favorites' | 'popular';

type LandingFrequentProps = {
  popular?: 'files' | 'products';
};

/** Избранное / Популярные — переключаемые табы, сетка по 4. */
export function LandingFrequent({ popular = 'files' }: LandingFrequentProps) {
  const { role, favoriteDocIds, favoriteFolderIds, favoriteProductIds } = useApp();
  const frequent = useMemo(() => frequentItemsForRole(role), [role]);
  const productsMode = popular === 'products';

  const favoriteItems = useMemo(() => {
    const folders: FrequentEntry[] = favoriteFolderIds
      .map((id) => folderStatsForRole(id, role))
      .filter((f): f is NonNullable<typeof f> => Boolean(f))
      .map((folder) => ({ kind: 'folder' as const, folder }));
    const docs: FrequentEntry[] = favoriteDocIds
      .map((id) => getDocument(id))
      .filter((d): d is NonNullable<typeof d> => Boolean(d))
      .map((document) => ({ kind: 'document' as const, document }));
    return [...folders, ...docs];
  }, [favoriteDocIds, favoriteFolderIds, role]);

  const favoriteProducts = useMemo(() => {
    const byId = new Map(ICPASS_PRODUCTS.map((product) => [product.id, product]));
    return favoriteProductIds
      .map((id) => byId.get(id))
      .filter((product): product is NonNullable<typeof product> => Boolean(product));
  }, [favoriteProductIds]);

  const hasFavorites = productsMode ? true : favoriteItems.length > 0;
  const [tab, setTab] = useState<LandingTab>(
    productsMode ? 'popular' : hasFavorites ? 'favorites' : 'popular',
  );

  useEffect(() => {
    if (!productsMode && !hasFavorites && tab === 'favorites') setTab('popular');
  }, [hasFavorites, productsMode, tab]);

  const active: LandingTab = hasFavorites ? tab : 'popular';
  const items = active === 'favorites' ? favoriteItems : frequent;
  const showAllTo = active === 'favorites' ? '/favorites' : '/popular';
  const emptyLabel =
    active === 'favorites'
      ? 'Пока пусто — добавьте файлы звёздочкой'
      : 'Пока нет часто используемых';

  return (
    <section
      className="kb-landing-search__frequent"
      aria-label={popular === 'products' ? 'Продукты ИЦ и избранное' : 'Популярные и избранное'}
    >
      <div className="kb-landing-freq-tabs" role="tablist" aria-label="Разделы">
        <button
          type="button"
          role="tab"
          id="landing-tab-popular"
          aria-selected={active === 'popular'}
          aria-controls="landing-tab-panel"
          className={`kb-landing-freq-tabs__tab${active === 'popular' ? ' is-active' : ''}`}
          onClick={() => setTab('popular')}
        >
          {popular === 'products' ? 'Продукты ИЦ' : 'Популярные'}
        </button>
        {hasFavorites ? (
          <button
            type="button"
            role="tab"
            id="landing-tab-favorites"
            aria-selected={active === 'favorites'}
            aria-controls="landing-tab-panel"
            className={`kb-landing-freq-tabs__tab${active === 'favorites' ? ' is-active' : ''}`}
            onClick={() => setTab('favorites')}
          >
            Избранное
          </button>
        ) : null}
      </div>
      <div
        id="landing-tab-panel"
        role="tabpanel"
        aria-labelledby={
          active === 'favorites' ? 'landing-tab-favorites' : 'landing-tab-popular'
        }
      >
        {productsMode && active === 'popular' ? (
          <ProductPreview items={ICPASS_PRODUCTS} />
        ) : productsMode ? (
          <ProductPreview
            items={favoriteProducts}
            emptyLabel="Пока пусто — добавьте продукты звёздочкой"
          />
        ) : (
          <FrequentPreview
            key={active}
            items={items}
            showAllTo={showAllTo}
            emptyLabel={emptyLabel}
          />
        )}
      </div>
    </section>
  );
}
