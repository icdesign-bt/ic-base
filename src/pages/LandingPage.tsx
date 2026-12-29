import { Text } from 'ic-kit';
import { LandingFrequent, LandingSearch } from '@/components/home/LandingSearch';

export function LandingPage() {
  return (
    <div className="kb-landing kb-landing--catalog">
      <div className="kb-landing__center">
        <Text as="h1" variant="heading-h4" className="kb-landing__title">
          Добро пожаловать, Константин.{' '}
          <span className="kb-landing__title-accent">Что ищем?</span>
        </Text>
        <LandingSearch />
      </div>
      <LandingFrequent popular="products" />
    </div>
  );
}
