import { useMemo } from 'react';
import { useGetPromotionsQuery } from '../store/shopApi';

/** Map of product_id -> best active discount percent. */
export function usePromoDiscounts(): Map<number, number> {
  const { data: promotions = [] } = useGetPromotionsQuery();
  return useMemo(() => {
    const map = new Map<number, number>();
    for (const pr of promotions) {
      if (pr.product_id && pr.discount_percent > 0) {
        const prev = map.get(pr.product_id) ?? 0;
        if (pr.discount_percent > prev) map.set(pr.product_id, pr.discount_percent);
      }
    }
    return map;
  }, [promotions]);
}
