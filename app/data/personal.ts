import type { CreativeWork, PortfolioProfile, ReadingNote, SidebarNavItem } from './types'

export const personalSidebar: SidebarNavItem[] = [
  { id: 'summary', label: 'Profile', icon: 'User' },
  { id: 'reading', label: 'Reading', icon: 'BookOpen' },
  { id: 'creative', label: 'Creative / 3D', icon: 'Sparkles' },
  { id: 'activity', label: 'Activity', icon: 'Activity' },
]

export const personalProfile: PortfolioProfile = {
  name: 'Qosam Imaduddin',
  firstName: 'Qosam',
  lastName: 'Imaduddin',
  eyebrow: 'Personal Notes & Craft',
  tagline: 'A quieter corner for reading takeaways, visual experiments, 3D modeling studies, and consistent daily building.',
  summary: [
    'Outside formal engineering deliverables, I enjoy studying how complex systems stay simple — whether through books on software architecture and infrastructure, small 3D spatial studies, or disciplined side projects tracked privately until they are worth sharing.',
    'Everything shown on this page is curated manually and served as static HTML. Private drafts, raw datasets, and active maintenance boards live separately behind authentication.',
  ],
  location: 'Indonesia · Writing & Building',
  portrait: '/images/portrait.jpg',
  portraitAlt: 'Portrait of Qosam Imaduddin',
  portraitCaption: 'Notes, reading, and visual experiments',
  email: 'qosamimaduddin7@gmail.com',
  primaryCtaLabel: 'Reading Log',
  metrics: [
    { value: 'Static', label: 'Public First' },
    { value: '3D / Web', label: 'Creative Sandbox' },
    { value: 'Daily', label: 'Learning Cadence' },
  ],
  socials: [
    { id: 'github', label: 'GitHub', href: 'https://github.com/Qosam217' },
    { id: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/qosam-imaduddin-a21a90209' },
    { id: 'email', label: 'Email', href: 'mailto:qosamimaduddin7@gmail.com' },
  ],
}

export const readingNotes: ReadingNote[] = [
  {
    id: 'book-ddia',
    title: 'Designing Data-Intensive Applications',
    author: 'Martin Kleppmann',
    category: 'Systems Architecture',
    year: 'Reference',
    status: 'Reference',
    takeaway: 'Treat storage models, replication, and consistency guarantees as explicit trade-offs rather than hidden defaults.',
  },
  {
    id: 'book-pragmatic',
    title: 'A Philosophy of Software Design',
    author: 'John Ousterhout',
    category: 'Engineering Craft',
    year: 'Finished',
    status: 'Finished',
    takeaway: 'Deep modules with small interfaces reduce cognitive load far more effectively than fragmented helper layers.',
  },
  {
    id: 'book-thinking-systems',
    title: 'Thinking in Systems',
    author: 'Donella H. Meadows',
    category: 'Mental Models',
    year: 'Finished',
    status: 'Finished',
    takeaway: 'Feedback loops and delays govern real-world behavior — equally true for nuclear plants, hospitals, and software teams.',
  },
  {
    id: 'book-atomic-energy',
    title: 'Nuclear Reactor Analysis Notes',
    author: 'Duderstadt & Hamilton (Study Ref.)',
    category: 'Nuclear Engineering',
    year: 'Reference',
    status: 'Reference',
    takeaway: 'Core physical intuition comes from connecting transport approximations back to boundary conditions and energy balance.',
  },
]

export const creativeWorks: CreativeWork[] = [
  {
    id: 'creative-3d-studies',
    index: '01',
    title: 'Hard-Surface & Spatial 3D Studies',
    medium: '3D Modeling / Lookdev',
    year: 'Ongoing',
    description: 'Explorations in clean topology, mechanical proportions, and calm matte studio lighting inspired by industrial instrumentation.',
    tools: ['Blender', 'Hard-Surface', 'Lighting'],
  },
  {
    id: 'creative-editorial-ui',
    index: '02',
    title: 'Editorial Web Interfaces',
    medium: 'Design Systems / CSS',
    year: '2026',
    description: 'Building quiet, readable dark-mode web layouts using warm charcoal neutrals, restrained accents, and tabular monospace typography.',
    tools: ['Vue 3', 'Nuxt 4', 'Typography'],
  },
  {
    id: 'creative-data-viz',
    index: '03',
    title: 'Technical Diagramming & Heatmaps',
    medium: 'Visual Communication',
    year: '2025 — 2026',
    description: 'Translating quantitative activity logs, system boundaries, and engineering models into concise visual artifacts.',
    tools: ['SVG / CSS Grid', 'Mermaid', 'Python'],
  },
]
