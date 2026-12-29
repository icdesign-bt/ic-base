import { Link } from 'react-router-dom';
import { Text } from 'ic-kit';
import { publicAsset } from '@/lib/publicAsset';
import type { IcpassProduct } from '@/mocks/icpass';
import { useApp } from '@/state/AppContext';

type Props = {
  product: IcpassProduct;
};

export function ProductTile({ product }: Props) {
  const { showToast } = useApp();

  const inner = (
    <>
      <span
        className="kb-product-card__logo"
        style={{ background: product.logoBg }}
        aria-hidden
      >
        <img src={publicAsset(product.logo)} alt="" width={22} height={22} draggable={false} />
      </span>
      <span className="kb-frequent-card__text">
        <Text as="span" variant="label-md-bold" className="kb-frequent-card__title">
          {product.name}
        </Text>
        <Text as="span" variant="body-sm" color="secondary" className="kb-frequent-card__meta">
          {product.hint}
        </Text>
      </span>
    </>
  );

  if (product.href) {
    return (
      <Link className="kb-frequent-card kb-frequent-card--product" to={product.href}>
        {inner}
      </Link>
    );
  }

  return (
    <button
      type="button"
      className="kb-frequent-card kb-frequent-card--product"
      onClick={() => showToast(`«${product.name}» пока открывается в моке портала`)}
    >
      {inner}
    </button>
  );
}
