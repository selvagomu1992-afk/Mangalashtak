export const MAHARASHTRA_DISTRICTS = [
  'Pune',
  'Mumbai',
  'Thane',
  'Nagpur',
  'Nashik',
  'Chhatrapati Sambhajinagar',
  'Kolhapur',
  'Satara',
  'Sangli',
  'Solapur',
  'Ahilyanagar',
  'Raigad',
  'Ratnagiri',
  'Sindhudurg',
  'Palghar',
  'Jalgaon',
  'Dhule',
  'Nandurbar',
  'Amravati',
  'Akola',
  'Yavatmal',
  'Buldhana',
  'Washim',
  'Wardha',
  'Chandrapur',
  'Bhandara',
  'Gondia',
  'Gadchiroli',
  'Latur',
  'Nanded',
  'Dharashiv',
  'Beed',
  'Jalna',
  'Parbhani',
  'Hingoli',
];

export const MAHARASHTRA_COMMUNITIES = [
  'Maratha',
  'Brahmin - Deshastha',
  'Brahmin - Kokanastha',
  'Brahmin - Saraswat',
  'Brahmin - Karhade',
  'Kunbi',
  'CKP',
  'Mali',
  'Bhandari',
  'Dhangar',
  'Agri',
  'Koli',
  'Vanjari',
  'Teli',
  'Sonar',
  'Shimpi',
  'Lingayat',
  'Buddhist / Navayana',
  'Jain (Marathi)',
  'Other',
];

export const RASHIS = [
  'Mesha',
  'Vrishabha',
  'Mithuna',
  'Karka',
  'Simha',
  'Kanya',
  'Tula',
  'Vrishchika',
  'Dhanu',
  'Makara',
  'Kumbha',
  'Meena',
];

export const MARITAL_STATUSES = [
  'Never Married',
  'Divorced',
  'Widowed',
  'Awaiting Divorce',
];

export const DIET_OPTIONS = [
  'Vegetarian',
  'Non-Vegetarian',
  'Eggetarian',
  'Jain',
];

export const MANGLIK_OPTIONS = ['No', 'Yes', 'Anshik', 'Not Known'];

export const RELIGION_OPTIONS = ['Hindu', 'Buddhist', 'Jain', 'Christian', 'Muslim', 'Sikh', 'Other'];

export const MAHARASHTRA_REGIONS = [
  {
    name: 'Pune & Paschim Maharashtra',
    marathi: 'पुणे आणि पश्चिम महाराष्ट्र',
    districts: ['Pune', 'Kolhapur', 'Satara', 'Sangli', 'Solapur'],
    tagline: 'IT professionals, academics, doctors & heritage families',
  },
  {
    name: 'Mumbai, Thane & Konkan',
    marathi: 'मुंबई, ठाणे आणि कोकण',
    districts: ['Mumbai', 'Thane', 'Raigad', 'Ratnagiri', 'Sindhudurg'],
    tagline: 'Finance, architecture, maritime & coastal Marathi culture',
  },
  {
    name: 'Nashik & Khandesh',
    marathi: 'नाशिक आणि खान्देश',
    districts: ['Nashik', 'Ahilyanagar', 'Jalgaon', 'Dhule', 'Nandurbar'],
    tagline: 'Agro-entrepreneurs, engineers & growing industrial hubs',
  },
  {
    name: 'Vidarbha & Marathwada',
    marathi: 'विदर्भ आणि मराठवाडा',
    districts: ['Nagpur', 'Chhatrapati Sambhajinagar', 'Amravati', 'Latur', 'Nanded'],
    tagline: 'Civil services, medical, manufacturing & warm joint families',
  },
];

export function formatHeight(cm: number | null): string {
  if (!cm) return 'Not specified';
  const totalInches = Math.round(cm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${feet}'${inches}" (${cm} cm)`;
}
