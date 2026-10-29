export const routes = ['/', '/search', '/map', '/compare', '/more', '/privacy', '/articles', '/open-days'] as const

/** A student who has answered the questionnaire: results, program, compare all have content. */
export const profile = {
  v: 1,
  data: {
    cityId: 'kaluga',
    cityConfirmed: true,
    status: 'g11',
    level: 'university',
    exams: [
      { subject: 'rus', kind: 'planned', score: 82 },
      { subject: 'math', kind: 'planned', score: 74 },
      { subject: 'inf', kind: 'taken', score: 78 },
    ],
    achievements: [],
    spheres: ['it', 'eng'],
    priorities: { budgetOnly: false, dorm: false, form: 'any' },
    relocate: 'near',
    step: 0,
    answered: true,
  },
}

export const withProfile = (p = profile) => {
  localStorage.setItem('postupay.profile', JSON.stringify(p))
  localStorage.setItem('postupay.compare', JSON.stringify({ v: 1, data: ['bmstu-k-ivt', 'kgu-pi'] }))
}

/** Pages with data, reachable once a profile exists. */
export const dataRoutes = [...routes, '/program/bmstu-k-ivt', '/institution/bmstu-kaluga', '/institution/obninsk-college', '/articles/passing-score'] as const
