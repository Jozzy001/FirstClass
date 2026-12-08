import React from 'react'
import { BANK } from '../data/bank.js'
import { formatNaira, describeDays } from '../lib/pay.js'

// The old price is crossed out next to the real one, e.g. ₦5,000 ₦2,500. The real price is the one that is charged.
export default function PriceTag({ price = BANK.PRICE_NGN, days = BANK.DAYS, size = 'lg', testid }) {
  const was = BANK.WAS_PRICE_NGN
  const showWas = was && was > price
  const big = size === 'lg' ? 'text-3xl' : 'text-2xl'
  return (
    <div data-testid={testid}>
      <div className="flex items-baseline flex-wrap gap-x-3 gap-y-1">
        {showWas && (
          <span className="font-display text-xl text-graphite/45 line-through decoration-flame decoration-2" data-testid="price-was" aria-label={`Was ${formatNaira(was)}`}>
            {formatNaira(was)}
          </span>
        )}
        <span className={`font-display ${big} font-bold`} data-testid="price-now">{formatNaira(price)}</span>
        {showWas && <span className="text-xs font-medium text-flame bg-flame-pale px-2 py-0.5 rounded">{Math.round((1 - price / was) * 100)}% off</span>}
      </div>
      <div className="text-sm text-graphite/65 mt-1">Unlocks everything for {describeDays(days)}</div>
    </div>
  )
}
