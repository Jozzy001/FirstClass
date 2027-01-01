// Post-UTME topics reuse the JAMB lessons: the syllabus is the same, so there is one set of notes to
// keep right. Each entry says which JAMB lesson topic teaches a Post-UTME topic.
// Format: { PMTH: { 'post-utme-topic-id': 'jamb-lesson-topic-id' } }
export const LESSON_LINKS = {
  PMTH: {
    'mth-algebra': 'mth-algebra', 'mth-statistics-and-probability': 'mth-probability',
    'mth-number-and-numeration': 'mth-number-base', 'mth-geometry-and-mensuration': 'mth-plane-geometry',
    'mth-trigonometry': 'mth-trigonometry', 'mth-calculus': 'mth-differentiation',
    'mth-sequences-and-series': 'mth-sequence', 'mth-variation': 'mth-variation', 'mth-polynomials': 'mth-polynomials',
    'mth-coordinate-geometry': 'mth-coordinate', 'mth-sets-and-venn-diagrams': 'mth-sets', 'mth-logarithms': 'mth-logarithms',
    'mth-combinations': 'mth-perm-comb', 'mth-mensuration': 'mth-mensuration', 'mth-fractions': 'mth-fractions', 'mth-indices': 'mth-indices'
  },
  PPHY: {
    'phy-mechanics': 'phy-motion', 'phy-waves-and-optics': 'phy-waves', 'phy-electricity-and-magnetism': 'phy-current',
    'phy-atomic-and-nuclear-physics': 'phy-radioactivity', 'phy-thermal-physics': 'phy-heat', 'phy-thermal-properties': 'phy-expansion',
    'phy-electricity': 'phy-current', 'phy-thermometry': 'phy-temperature', 'phy-vectors-and-mechanics': 'phy-vectors'
  },
  PCHM: {
    'chm-atomic-structure-and-bonding': 'chm-bonding', 'chm-stoichiometry-and-moles': 'chm-mole', 'chm-acids-bases-and-salts': 'chm-acids-bases',
    'chm-metals-and-non-metals': 'chm-metals', 'chm-gases-and-kinetic-theory': 'chm-gas-laws', 'chm-water-and-solutions': 'chm-water',
    'chm-environmental-chemistry': 'chm-air-pollution', 'chm-electrochemistry': 'chm-electrolysis', 'chm-separation-techniques': 'chm-separation',
    'chm-rates-of-reaction': 'chm-rates', 'chm-mixtures-and-compounds': 'chm-matter', 'chm-redox-reactions': 'chm-redox', 'chm-metals': 'chm-metals',
    'chm-gas-laws': 'chm-gas-laws', 'chm-thermochemistry': 'chm-energy', 'chm-chemistry-of-non-metals': 'chm-nonmetals',
    'chm-atomic-structure': 'chm-atomic', 'chm-chemical-equilibrium': 'chm-equilibrium', 'chm-organic-chemistry': 'chm-organic'
  },
  PBIO: {
    'bio-ecology': 'bio-ecology', 'bio-plant-reproduction': 'bio-plant-reproduction', 'bio-cell-division': 'bio-cell-division',
    'bio-cell-biology-and-biochemistry': 'bio-cell', 'bio-nervous-system-and-coordination': 'bio-nervous', 'bio-osmosis': 'bio-diffusion',
    'bio-classification': 'bio-classification', 'bio-evolution': 'bio-evolution', 'bio-genetics': 'bio-heredity',
    'bio-human-physiology': 'bio-transport', 'bio-musculoskeletal-system': 'bio-support', 'bio-public-health': 'bio-diseases',
    'bio-parasitology': 'bio-diseases', 'bio-plant-biology': 'bio-plant-structure', 'bio-botany': 'bio-plant-structure', 'bio-food-tests': 'bio-animal-nutrition'
  },
  PENG: {
    'eng-comprehension': 'eng-comprehension', 'eng-synonyms': 'eng-synonyms', 'eng-antonyms': 'eng-synonyms',
    'eng-idioms-and-expressions': 'eng-idioms', 'eng-phonetics-and-stress': 'eng-word-stress', 'eng-lexis-and-structure': 'eng-concord',
    'eng-vocabulary': 'eng-confused-words'
  },
  PGOV: {
    'gov-nigerian-history': 'gov-colonial', 'gov-political-concepts': 'gov-concepts', 'gov-international-relations': 'gov-foreign-policy',
    'gov-arms-of-government': 'gov-separation', 'gov-nigerian-constitution': 'gov-const-dev-1'
  },
  PECO: {
    'eco-basic-economic-concepts': 'eco-science', 'eco-production': 'eco-production', 'eco-costs-of-production': 'eco-costs',
    'eco-population-and-labour': 'eco-population', 'eco-demand-and-supply': 'eco-demand', 'eco-money-and-banking': 'eco-money'
  }
}
