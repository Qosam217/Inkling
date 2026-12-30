import type { PortfolioProfile, ProjectItem, SidebarNavItem, TimelineItem } from './types'

export const engineeringSidebar: SidebarNavItem[] = [
  { id: 'summary', label: 'Summary', icon: 'Atom' },
  { id: 'projects', label: 'Studies', icon: 'FolderKanban' },
  { id: 'experience', label: 'Research', icon: 'Briefcase' },
  { id: 'education', label: 'Academic', icon: 'GraduationCap' },
]

export const engineeringProfile: PortfolioProfile = {
  name: 'Qosam Imaduddin',
  firstName: 'Qosam',
  lastName: 'Imaduddin',
  eyebrow: 'Nuclear & Energy Engineering',
  tagline: 'Quantitative modeling, Monte Carlo simulation, and thermal-hydraulic analysis for nuclear and sustainable energy systems.',
  summary: [
    'Trained in Nuclear Engineering at Universitas Gadjah Mada, my technical foundation spans reactor physics, thermal hydraulics, process engineering, and radiation safety — reinforced by computational workflows in Python and statistical simulation methods.',
    'This view gathers engineering studies, research assistantship work, and analytical tooling focused on turning physical equations and simulation datasets into clear, auditable engineering decisions.',
  ],
  location: 'Yogyakarta · Indonesia',
  portrait: '/images/portrait.jpg',
  portraitAlt: 'Portrait of Qosam Imaduddin, Nuclear Engineering graduate',
  portraitCaption: 'B.Eng. Nuclear Engineering · UGM',
  email: 'qosamimaduddin7@gmail.com',
  primaryCtaLabel: 'Engineering Studies',
  metrics: [
    { value: 'UGM', label: 'Nuclear Engineering' },
    { value: '3.12', label: 'GPA / 4.00' },
    { value: 'Python', label: 'Modeling & Analysis' },
  ],
  socials: [
    { id: 'github', label: 'GitHub', href: 'https://github.com/Qosam217' },
    { id: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/qosam-imaduddin-a21a90209' },
    { id: 'email', label: 'Email', href: 'mailto:qosamimaduddin7@gmail.com' },
  ],
}

export const engineeringProjects: ProjectItem[] = [
  {
    id: 'eng-monte-carlo',
    index: '01',
    title: 'Monte Carlo Neutronics & Criticality',
    subtitle: 'Stochastic Particle Transport & Multiplication Factor Analysis',
    category: 'Reactor Physics',
    year: '2024',
    role: 'Undergraduate Researcher',
    specLines: [
      'METHOD · Monte Carlo stochastic simulation',
      'FOCUS  · Flux distribution & criticality (k-eff)',
      'TOOLS  · Python post-processing & uncertainty checks',
      'CHECK  · Relative error & convergence diagnostics',
    ],
    shortDescription:
      'Computational modeling study evaluating neutron behavior, spatial flux profiles, and statistical convergence criteria using Monte Carlo simulation workflows.',
    overview:
      'Analyzing reactor core configurations requires tracking statistical uncertainty alongside physical output. This study structured input variations, tracked convergence across simulation histories, and summarized sensitivity trends cleanly for engineering review.',
    highlights: [
      'Parsed simulation output distributions to monitor relative statistical error bounds.',
      'Documented geometric and material parameter effects on criticality margins.',
      'Built repeatable Python scripts to tabulate and plot comparison scenarios.',
    ],
    techStack: ['Monte Carlo', 'Reactor Analysis', 'Python', 'Statistical Uncertainty'],
  },
  {
    id: 'eng-thermal-hydraulics',
    index: '02',
    title: 'Thermal-Hydraulic Heat Transfer Study',
    subtitle: 'Coolant Channel Balance & Safety Margin Verification',
    category: 'Thermal Hydraulics',
    year: '2023 — 2024',
    role: 'Engineering Analyst',
    specLines: [
      'DOMAIN · Single/two-phase energy balance',
      'CHECK  · Temperature profiles & pressure drop',
      'SAFETY · Operating margin evaluation',
      'OUTPUT · Structured calculation notebooks',
    ],
    shortDescription:
      'First-principles thermal analysis linking core heat generation, coolant flow characteristics, and temperature constraints to verify safe operating envelopes.',
    overview:
      'Bridging neutronics with thermal limits ensures safe heat removal under nominal and perturbed conditions. Calculations emphasized unit consistency, transparent assumptions, and reproducible parametric sweeps across flow rates.',
    highlights: [
      'Evaluated axial coolant and cladding temperature profiles across operating regimes.',
      'Reviewed pressure drop sensitivity and pump head implications for process reliability.',
      'Organized calculation steps for transparent peer verification.',
    ],
    techStack: ['Thermal Hydraulics', 'Process Engineering', 'Heat Transfer', 'Python'],
  },
  {
    id: 'eng-energy-analysis',
    index: '03',
    title: 'Sustainable Energy Systems Analysis',
    subtitle: 'Research Group Data Synthesis & Visualization Notes',
    category: 'Energy Systems',
    year: '2023 — 2024',
    role: 'Research Assistant',
    specLines: [
      'GROUP  · Sustainable Energy Research Group',
      'TASK   · Literature, dataset cleanup & charting',
      'SCOPE  · Clean baseload & system transition metrics',
      'STYLE  · Evidence-backed visual communication',
    ],
    shortDescription:
      'Supporting research group investigations by cleaning energy datasets, comparing technology trade-offs, and producing clear analytical summaries.',
    overview:
      'Working within the Sustainable Energy Research Group highlighted how effective engineering communication pairs rigorous assumptions with readable charts. Structured scripts streamlined exploratory analysis across multi-source reference tables.',
    highlights: [
      'Prepared and cleaned comparative energy datasets for group analysis sessions.',
      'Synthesized technical references on nuclear and renewable system complementarity.',
      'Generated publication-ready summary plots emphasizing clarity over decoration.',
    ],
    techStack: ['Energy Analysis', 'Data Visualization', 'Python', 'Technical Research'],
  },
]

export const engineeringExperience: TimelineItem[] = [
  {
    id: 'eng-ra-serg',
    period: '2023 — 2024',
    role: 'Research Assistant',
    organization: 'Sustainable Energy Research Group · UGM',
    location: 'Yogyakarta, Indonesia',
    summary:
      'Assisted faculty and research peers with quantitative analysis, technical literature synthesis, and visualization workflows for sustainable energy studies.',
    highlights: [
      'Organized analytical datasets and reproducible scripts to accelerate scenario comparisons.',
      'Prepared structured summaries supporting research discussions and documentation.',
    ],
    tags: ['Energy Analysis', 'Technical Writing', 'Python', 'Research'],
  },
  {
    id: 'eng-lab-prog',
    period: '2022 — 2023',
    role: 'Laboratory Assistant — Programming Course',
    organization: 'Department of Nuclear Engineering & Engineering Physics · UGM',
    location: 'Yogyakarta, Indonesia',
    summary:
      'Guided undergraduate engineering students through algorithmic thinking, numerical computation basics, and structured debugging practices.',
    highlights: [
      'Conducted hands-on lab assistance and troubleshooting during weekly programming sessions.',
      'Reinforced clean logic structure and testable problem decomposition for numerical tasks.',
    ],
    tags: ['Programming Lab', 'Mentoring', 'Computational Engineering'],
  },
]

export const engineeringEducation: TimelineItem[] = [
  {
    id: 'eng-edu-ugm',
    period: '2020 — 2024',
    role: 'Bachelor of Nuclear Engineering',
    organization: 'Universitas Gadjah Mada',
    location: 'Yogyakarta, Indonesia',
    summary:
      'Focused coursework spanning nuclear reactor design & analysis, thermal hydraulics, Monte Carlo simulation, process engineering, radioisotopes, radiation safety, and instrumentation & measurement systems.',
    highlights: [
      'GPA 3.12 / 4.00',
      'Research Assistant at Sustainable Energy Research Group.',
      'Laboratory Assistant at Programming Course.',
    ],
    tags: ['Reactor Analysis', 'Thermal Hydraulics', 'Radiation Safety', 'Measurement Systems'],
  },
]
