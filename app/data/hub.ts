import type { SocialLink, TrackCard } from './types'

export const hubProfile = {
  name: 'Qosam Imaduddin',
  eyebrow: 'Multi-Domain Portfolio',
  tagline: 'Working across nuclear engineering analysis, production software architecture, and independent creative craft.',
  intro: 'Three static, focused views — separated by discipline so recruiters, engineers, and collaborators can jump straight into relevant work without noise.',
  location: 'Indonesia · Open to Global Remote',
  portrait: '/images/portrait.jpg',
  portraitAlt: 'Portrait of Qosam Imaduddin',
  portraitCaption: 'Engineering · Software · Personal Notes',
  socials: [
    { id: 'github', label: 'GitHub', href: 'https://github.com/Qosam217' },
    { id: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/qosam-imaduddin-a21a90209' },
    { id: 'email', label: 'Email', href: 'mailto:qosamimaduddin7@gmail.com' },
  ] satisfies SocialLink[],
}

export const portfolioTracks: TrackCard[] = [
  {
    index: '01',
    to: '/engineering',
    label: 'Technical Discipline',
    title: 'Engineering',
    description: 'Nuclear engineering foundations, Monte Carlo neutronics simulations, thermal-hydraulic analysis, and sustainable energy system modeling.',
    focus: ['Monte Carlo', 'Thermal Hydraulics', 'Energy Analysis', 'Python'],
  },
  {
    index: '02',
    to: '/programmer',
    label: 'Production Systems',
    title: 'Programmer',
    description: 'Full-stack enterprise platforms, secure REST APIs, containerized microservices, and hybrid local-first web architectures.',
    focus: ['.NET / ASP.NET', 'Java Spring Boot', 'Node.js & Docker', 'PostgreSQL'],
  },
  {
    index: '03',
    to: '/personal',
    label: 'Life & Craft',
    title: 'Personal',
    description: 'Reading notes across systems thinking and engineering history, creative 3D explorations, and daily coding consistency snapshots.',
    focus: ['Reading Log', '3D & Creative', 'GitHub Activity', 'Notes'],
  },
]
