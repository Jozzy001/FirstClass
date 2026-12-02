import React from 'react'
import { figureUrl, normOption } from '../lib/questionMedia.js'

/** Diagram shown under a question prompt. Renders nothing for questions without one. */
export function QuestionImage({ question, className = '' }) {
  if (!question?.image) return null
  return (
    <figure className={`mb-5 -mt-2 ${className}`}>
      <img
        src={figureUrl(question.image)}
        alt={question.imageAlt || 'Diagram for this question'}
        loading="lazy"
        decoding="async"
        className="block max-w-full h-auto max-h-[300px] mx-auto rounded-lg border border-line bg-white p-1.5"
      />
    </figure>
  )
}

/** Body of an option: plain text, an image, or both. Safe for old string options. */
export function OptionBody({ opt, letter, className = '', compact = false }) {
  const o = normOption(opt)
  return (
    <span className={`flex-1 min-w-0 ${className}`}>
      {o.text && <span className="block">{o.text}</span>}
      {o.image && (
        <img
          src={figureUrl(o.image)}
          alt={o.alt || (letter ? `Option ${letter}` : 'Option diagram')}
          loading="lazy"
          decoding="async"
          className={`block max-w-full h-auto w-auto object-contain rounded bg-white ${compact ? 'max-h-24' : 'max-h-32 sm:max-h-40'} ${o.text ? 'mt-2' : ''}`}
        />
      )}
    </span>
  )
}
