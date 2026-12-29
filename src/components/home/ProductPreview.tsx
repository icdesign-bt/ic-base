import { Text } from 'ic-kit';
import { ProductTile } from '@/components/home/ProductTile';
import type { IcpassProduct } from '@/mocks/icpass';

type Props = {
  items: IcpassProduct[];
  emptyLabel?: string;
};

/** Продукты ИЦ в сетке плиток. */
export function ProductPreview({ items, emptyLabel = 'Пока нет продуктов' }: Props) {
  if (items.length === 0) {
    return (
      <Text as="p" variant="body-md" color="secondary">
        {emptyLabel}
      </Text>
    );
  }

  return (
    <div className="kb-frequent-preview kb-product-preview">
      <div className="kb-frequent-preview__track" role="list">
        {items.map((product) => (
          <div key={product.id} className="kb-frequent-preview__item" role="listitem">
            <ProductTile product={product} />
          </div>
        ))}
      </div>
    </div>
  );
}
