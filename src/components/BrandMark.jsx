import React from 'react'
import { BRAND } from '../config/brand.js'

/** The two-tone product name, used wherever the logo text is shown. */
export default function BrandMark() {
  return (
    <>
      {BRAND.FIRST}{' '}
      <span className="text-flame">{BRAND.SECOND}</span>
    </>
  )
}
