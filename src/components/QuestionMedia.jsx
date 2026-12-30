import React from 'react'
import { figureUrl, normOption } from '../lib/questionMedia.js'

/** Reading passage for comprehension questions; shown above the question, open by default. */
export function QuestionPassage({ question }) {
  const p = question?.passage
  if (!p) return null
  return (
    <details open className="mb-5 rounded-lg border border-line bg-paper/60 text-[14px] leading-relaxed">
      <summary className="cursor-pointer px-4 py-2.5 font-medium select-none">{p.title || 'Read the passage'}</summary>
      <div className="px-4 pb-4 pt-1 whitespace-pre-wrap max-h-[45vh] overflow-y-auto">
        {p.image && <img src={figureUrl(p.image)} alt="" className="block max-w-full h-auto max-h-[240px] mx-auto mb-3 rounded border border-line bg-white p-1" />}
        {p.text}
      </div>
    </details>
  )
}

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
