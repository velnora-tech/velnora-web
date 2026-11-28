import { formatServicePrice, getEffectivePrice, type PricingItem } from '@/lib/api';

export default function ServicePrice({ item }: { item: PricingItem }) {
  const price = getEffectivePrice(item);
  const discounted = price < item.price;

  return (
    <div className="grid gap-1.5">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="text-2xl font-bold tracking-tight text-[var(--foreground)]">
          {formatServicePrice(price)}
        </span>
        {discounted && (
          <s className="text-sm text-[var(--text-secondary)]">
            <span className="sr-only">Original price </span>{formatServicePrice(item.price)}
          </s>
        )}
        {item.price_suffix && (
          <span className="text-sm text-[var(--text-secondary)]">
            {item.price_suffix === 'onwards' ? 'onwards' : `/ ${item.price_suffix}`}
          </span>
        )}
      </div>
      {discounted && (
        <span className="w-fit rounded-full bg-[var(--surface-secondary)] px-2.5 py-1 text-xs font-semibold text-[var(--foreground)]">
          {item.discount_type === 'percent' ? `${item.discount_percent}% off` : `Save ${formatServicePrice(item.price - price)}`}
        </span>
      )}
    </div>
  );
}
