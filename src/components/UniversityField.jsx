import React from 'react'
import { UNIVERSITIES } from '../data/universities.js'

/** A text box that suggests Nigerian universities as the student types, but accepts any school. */
export default function UniversityField({ value, onChange, label = 'Which university are you applying to?', hint = 'Start typing and pick from the list, or type your school in full.', ...rest }) {
  return (
    <label className="block">
      <span className="text-[13px] font-medium text-graphite/80">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        list="alma-universities"
        autoComplete="off"
        placeholder="e.g. University of Benin"
        maxLength={90}
        className="mt-1.5 w-full border border-line rounded px-3.5 py-2.5 text-sm focus:outline-none focus:border-cobalt bg-white"
        {...rest}
      />
      <datalist id="alma-universities">
        {UNIVERSITIES.map((u) => <option key={u} value={u} />)}
      </datalist>
      {hint && <span className="block text-[11.5px] text-graphite/50 mt-1">{hint}</span>}
    </label>
  )
}
