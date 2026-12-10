// Form fields for POST /predict. Codes and ranges come from
// "Description of Variables.docx" and match backend/services/validation.py.

const opts = (labels) => labels.map((label, i) => ({ value: i + 1, label }))

export const CHOICES = {
  first_language: opts(['English', 'French', 'Other']),
  funding: opts([
    'Apprentice (PS)',
    'GPOG (Full-time)',
    'International Offshore',
    'International Regular',
    'International Transfer',
    'Joint Program – Ryerson',
    'Joint Program – UTSC',
    'Second Career Program',
    'Work Safety Insurance Board',
  ]),
  school: opts([
    'Advancement',
    'Business',
    'Communications',
    'Community and Health',
    'Hospitality',
    'Engineering',
    'Transportation',
  ]),
  fast_track: opts(['Yes', 'No']),
  coop: opts(['Yes', 'No']),
  residency: opts(['Domestic', 'International']),
  gender: opts(['Female', 'Male', 'Neutral']),
  prev_education: opts(['High School', 'Post-Secondary']),
  age_group: opts([
    '18 or younger',
    '19 – 20',
    '21 – 25',
    '26 – 30',
    '31 – 35',
    '36 – 40',
    '41 – 50',
    '51 – 60',
    '61 – 65',
    '66+',
  ]),
  english_grade: opts([
    'Level 130',
    'Level 131',
    'Level 140',
    'Level 141',
    'Level 150',
    'Level 151',
    'Level 160',
    'Level 161',
    'Level 170',
    'Level 171',
    'Level 180',
  ]),
}

// type: 'number' (free input) | 'select' (coded choice)
// optional: the API accepts null (shown as a "not available" checkbox)
export const FIELDS = {
  first_term_gpa: { label: 'First term GPA', type: 'number', min: 0, max: 4.5, step: 0.01, placeholder: 'e.g. 3.20' },
  second_term_gpa: {
    label: 'Second term GPA',
    type: 'number',
    min: 0,
    max: 4.5,
    step: 0.01,
    placeholder: 'e.g. 3.00',
    optional: true,
    missingLabel: 'Did not complete a second term',
    hint: 'Leave blank only if the student did not complete a second term — the model treats that as a strong sign of leaving.',
  },
  high_school_average: {
    label: 'High school average',
    type: 'number',
    min: 0,
    max: 100,
    step: 0.1,
    placeholder: 'e.g. 85',
    suffix: '%',
    optional: true,
    missingLabel: 'Not available',
  },
  math_score: {
    label: 'Math score',
    type: 'number',
    min: 0,
    max: 50,
    step: 0.5,
    placeholder: 'e.g. 35',
    suffix: '/ 50',
    optional: true,
    missingLabel: 'Not available',
  },
  english_grade: { label: 'English grade', type: 'select' },
  school: { label: 'School', type: 'select', hint: 'Every student in the training data is from Engineering.' },
  funding: { label: 'Funding', type: 'select' },
  fast_track: { label: 'Fast track', type: 'select' },
  coop: { label: 'Co-op', type: 'select' },
  first_language: { label: 'First language', type: 'select' },
  residency: { label: 'Residency', type: 'select' },
  gender: { label: 'Gender', type: 'select' },
  prev_education: { label: 'Previous education', type: 'select' },
  age_group: { label: 'Age group', type: 'select' },
}

export const SECTIONS = [
  {
    title: 'Academic performance',
    description: 'College GPAs and entry marks.',
    fields: ['first_term_gpa', 'second_term_gpa', 'high_school_average', 'math_score', 'english_grade'],
  },
  {
    title: 'Program',
    description: 'How the student is enrolled.',
    fields: ['school', 'funding', 'fast_track', 'coop'],
  },
  {
    title: 'Background',
    description: 'Demographics and prior studies.',
    fields: ['first_language', 'residency', 'gender', 'prev_education', 'age_group'],
  },
]

// Field order of the API contract.
export const FIELD_ORDER = [
  'first_term_gpa',
  'second_term_gpa',
  'first_language',
  'funding',
  'school',
  'fast_track',
  'coop',
  'residency',
  'gender',
  'prev_education',
  'age_group',
  'high_school_average',
  'math_score',
  'english_grade',
]

export function choiceLabel(field, value) {
  const found = CHOICES[field]?.find((o) => o.value === Number(value))
  return found ? found.label : value
}

/** Human-readable value of one field (used by result + admin pages). */
export function displayValue(field, value) {
  if (value === null || value === undefined || value === '') return '—'
  if (FIELDS[field].type === 'select') return choiceLabel(field, value)
  return String(value)
}

// Starting form state: selects empty except school (the model only saw Engineering).
export const EMPTY_FORM = Object.fromEntries(FIELD_ORDER.map((f) => [f, f === 'school' ? '6' : '']))
export const EMPTY_MISSING = { second_term_gpa: false, high_school_average: false, math_score: false }

// One-click examples for the demo.
export const EXAMPLES = {
  strong: {
    name: 'Strong student',
    form: {
      first_term_gpa: '3.6', second_term_gpa: '3.4', first_language: '1', funding: '2', school: '6',
      fast_track: '2', coop: '1', residency: '1', gender: '2', prev_education: '1', age_group: '2',
      high_school_average: '85', math_score: '38', english_grade: '9',
    },
    missing: { ...EMPTY_MISSING },
  },
  atRisk: {
    name: 'At-risk student',
    form: {
      first_term_gpa: '0.8', second_term_gpa: '', first_language: '3', funding: '4', school: '6',
      fast_track: '2', coop: '2', residency: '2', gender: '2', prev_education: '1', age_group: '3',
      high_school_average: '', math_score: '', english_grade: '7',
    },
    missing: { second_term_gpa: true, high_school_average: true, math_score: true },
  },
}
