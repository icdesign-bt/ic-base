import { useMemo } from 'react';
import { Text } from 'ic-kit';
import { FrequentPreview } from '@/components/home/FrequentPreview';
import { KbSearchBar } from '@/components/home/KbSearchBar';
import { frequentItemsForRole } from '@/lib/corpus';
import { useApp } from '@/state/AppContext';

/** Поиск на лендинге. */
export function LandingSearch() {
  return (
    <div className="kb-landing-search-wrap">
      <KbSearchBar />
    </div>
  );
}

/** Блок «Популярные» под поиском (на мобилке — у низа экрана). */
export function LandingFrequent() {
  const { role } = useApp();
  const frequent = useMemo(() => frequentItemsForRole(role), [role]);

  return (
    <section className="kb-landing-search__frequent" aria-label="Популярные">
      <Text as="h2" variant="subtitle-md-bold">
        Популярные
      </Text>
      <FrequentPreview items={frequent} />
    </section>
  );
}
