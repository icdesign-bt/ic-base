import { Link } from 'react-router-dom';
import { Text } from 'ic-kit';
import { FavoriteStar } from '@/components/docs/FavoriteStar';
import { publicAsset } from '@/lib/publicAsset';
import type { IcpassProduct } from '@/mocks/icpass';
import { useApp } from '@/state/AppContext';

type Props = {
  product: IcpassProduct;
};

export function ProductTile({ product }: Props) {
  const { showToast, isProductFavorite, toggleProductFavorite } = useApp();
  const fav = isProductFavorite(product.id);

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

  return (
    <div className={`kb-frequent-card kb-frequent-card--product${fav ? ' is-favorite' : ''}`}>
      {product.href ? (
        <Link className="kb-product-card__hit" to={product.href}>
          {inner}
        </Link>
      ) : (
        <button
          type="button"
          className="kb-product-card__hit"
          onClick={() => showToast(`«${product.name}» пока открывается в моке портала`)}
        >
          {inner}
        </button>
      )}
      <FavoriteStar
        active={fav}
        label={fav ? 'Убрать из избранного' : 'Добавить в избранное'}
        onToggle={() => toggleProductFavorite(product.id)}
      />
    </div>
  );
}
