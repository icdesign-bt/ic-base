import { publicAsset } from '@/lib/publicAsset';

type Props = {
  className?: string;
};

/** Официальный знак Базы знаний + wordmark (знак чуть меньше, как на icknowledge). */
export function KbLogo({ className }: Props) {
  return (
    <span className={className ?? 'kb-logo'}>
      <img
        className="kb-logo__mark-img"
        src={publicAsset('brand/logo192.png')}
        alt=""
        width={24}
        height={24}
        decoding="async"
      />
      <span className="kb-logo__wordmark" aria-hidden>
        База знаний
      </span>
      <span className="visually-hidden">База знаний</span>
    </span>
  );
}
