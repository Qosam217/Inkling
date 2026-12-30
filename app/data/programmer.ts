import type { PortfolioProfile, ProjectItem, SidebarNavItem, TimelineItem } from './types'

export const programmerSidebar: SidebarNavItem[] = [
  { id: 'summary', label: 'Summary', icon: 'User' },
  { id: 'experience', label: 'Experience', icon: 'Briefcase' },
  { id: 'projects', label: 'Projects', icon: 'FolderKanban' },
  { id: 'activity', label: 'GitHub', icon: 'Activity' },
  { id: 'education', label: 'Education', icon: 'GraduationCap' },
]

export const programmerProfile: PortfolioProfile = {
  name: 'Qosam Imaduddin',
  firstName: 'Qosam',
  lastName: 'Imaduddin',
  eyebrow: 'Software Engineer',
  tagline: 'Engineering adaptable full-stack systems, secure APIs, and containerized microservices that power complex operational workflows.',
  summary: [
    'Reliable software systems do more than ship isolated features; they unify core applications, data layers, and third-party services into one cohesive architecture. Across enterprise web platforms and modular backends, my work brings together ASP.NET MVC, .NET APIs, Java Spring Boot, and Dockerized Node.js microservices to turn intricate business logic into clean, production-ready solutions.',
    'That engineering discipline carries through the entire SDLC: tuning relational queries in MSSQL Server and PostgreSQL, upholding clean code through peer reviews, and driving releases across SIT and UAT to deliver maintainable architectures adaptable to any business domain.',
  ],
  location: 'Indonesian · Open to Global Remote',
  portrait: '/images/portrait.jpg',
  portraitAlt: 'Portrait of Qosam Imaduddin, Software Engineer',
  portraitCaption: 'Focused on software development',
  email: 'qosamimaduddin7@gmail.com',
  resumeUrl: '/Qosam_Imaduddin_Resume.txt',
  resumeLabel: 'Resume',
  primaryCtaLabel: 'Selected Work',
  metrics: [
    { value: '1+', label: 'Years Engineering' },
    { value: '3', label: 'Core Stacks' },
    { value: 'SIT/UAT', label: 'Full SDLC Delivery' },
  ],
  socials: [
    { id: 'github', label: 'GitHub', href: 'https://github.com/Qosam217' },
    { id: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/qosam-imaduddin-a21a90209' },
    { id: 'email', label: 'Email', href: 'mailto:qosamimaduddin7@gmail.com' },
  ],
}

export const programmerExperiences: TimelineItem[] = [
  {
    id: 'exp-dmp',
    period: 'Jun 2025 — Jun 2026',
    role: 'FullStack Developer',
    organization: 'PT Daya Medika Pratama',
    location: 'Bandung · OnSite',
    summary:
      'Maintain and develop applications specialized in healthcare IT systems, managing the full SDLC (SIT/UAT) and delivering end-to-end solutions across core web apps, APIs, and integration services.',
    highlights: [
      'Spearheaded the end-to-end development and maintenance of major healthcare systems, managing the software lifecycle including SIT and UAT.',
      'AFYA (Hospital Information System): Engineered a web-based HIS using ASP.NET MVC, DevExpress, and MSSQL Server, enhancing hospital operational workflows.',
      'AFYA API: Architected secure .NET APIs to facilitate seamless data interaction from the core relational database.',
      'AFYA Microservices: Built resilient microservices utilizing ExpressJS, Node.js, and Docker to integrate the HIS with external third-party services.',
    ],
    tags: ['ASP.NET MVC', '.NET APIs', 'MSSQL Server', 'Dockerized Node.js / ExpressJS'],
  },
  {
    id: 'exp-xsis',
    period: 'Sep 2024 — Mar 2025',
    role: 'Java Developer Trainee',
    organization: 'PT Xsis Mitra Utama',
    location: 'Jakarta Selatan · OnSite',
    summary:
      'Intensive Spring Boot Bootcamp Graduate & PKWTT IT Consultant. Built full-stack patient management system (CareBridge) with Java, Spring Boot, and PostgreSQL with emphasis on query optimization and clean code.',
    highlights: [
      'Graduated from an intensive 3-month Java Spring Boot Bootcamp, earning a PKWTT contract as an IT Consultant based on technical merit.',
      'Designed and developed CareBridge (Capstone Project), a full-stack patient management and specialist search platform utilizing Java, Spring Boot, PostgreSQL, jQuery, and Bootstrap.',
      'Actively participated in code reviews, resolved system functionality issues, and optimized backend query performance during the development phase.',
    ],
    tags: ['Java Spring Boot', 'PostgreSQL', 'jQuery', 'Bootstrap'],
  },
]

export const programmerProjects: ProjectItem[] = [
  {
    id: 'proj-afya-his',
    index: '01',
    title: 'AFYA HIS & Core API',
    subtitle: 'Hospital Information System & Secure .NET Data Layer',
    category: 'Enterprise Healthcare',
    year: '2025 — 2026',
    role: 'FullStack Developer',
    specLines: [
      'ARCH  · ASP.NET MVC + .NET Web API',
      'DATA  · MSSQL Server (tuned operational queries)',
      'UI    · DevExpress operational workflows',
      'STAGE · Full SDLC (SIT / UAT / Production)',
    ],
    shortDescription:
      'Web-based Hospital Information System paired with secure .NET APIs to unify clinical operations, administrative records, and core database interactions.',
    overview:
      'Engineered and maintained at PT Daya Medika Pratama, AFYA serves hospital teams handling high-frequency operational workflows. Separating data access behind dedicated .NET API endpoints ensured cleaner contracts, tighter validation, and reliable query performance against MSSQL Server.',
    highlights: [
      'Implemented multi-stage operational forms and reporting views with ASP.NET MVC and DevExpress.',
      'Designed structured .NET API endpoints to decouple client workflows from core database queries.',
      'Managed release readiness across SIT and UAT cycles with bug triage and regression fixes.',
    ],
    techStack: ['ASP.NET MVC', '.NET API', 'MSSQL Server', 'DevExpress', 'C#'],
  },
  {
    id: 'proj-afya-microservices',
    index: '02',
    title: 'AFYA Integration Microservices',
    subtitle: 'Dockerized Node.js / ExpressJS External Service Bridge',
    category: 'Microservices & Integration',
    year: '2025 — 2026',
    role: 'Backend & Integration Developer',
    specLines: [
      'STACK · Node.js + ExpressJS',
      'OPS   · Docker containerized runtime',
      'ROLE  · Third-party API adapter & isolation',
      'FLOW  · HIS Core <-> Adapter <-> External',
    ],
    shortDescription:
      'Resilient containerized microservices isolating third-party healthcare integrations from the core Hospital Information System.',
    overview:
      'Direct coupling between a core HIS and external vendor APIs complicates retries, contract changes, and deployments. These Dockerized Node.js and ExpressJS services act as a dedicated integration boundary so external changes never disrupt core clinical uptime.',
    highlights: [
      'Packaged integration adapters inside Docker containers for repeatable environment deployment.',
      'Normalized payload schemas and error handling between internal .NET services and external APIs.',
      'Supported SIT/UAT verification alongside hospital partner endpoints.',
    ],
    techStack: ['Node.js', 'ExpressJS', 'Docker', 'REST API', 'Integration Patterns'],
  },
  {
    id: 'proj-carebridge',
    index: '03',
    title: 'CareBridge',
    subtitle: 'Patient Management & Specialist Search Platform',
    category: 'Capstone Full-Stack App',
    year: '2024 — 2025',
    role: 'Java Spring Boot Developer',
    specLines: [
      'CORE  · Java + Spring Boot',
      'DB    · PostgreSQL (indexed relational queries)',
      'UI    · jQuery + Bootstrap responsive views',
      'FLOW  · Search · Booking · Patient Records',
    ],
    shortDescription:
      'Full-stack patient management and specialist discovery platform built as the capstone project of the PT Xsis Mitra Utama Spring Boot bootcamp.',
    overview:
      'CareBridge streamlines finding medical specialists and managing patient records within a cohesive relational web application. Built collaboratively with structured peer code reviews, optimized PostgreSQL queries, and clean layered service architecture.',
    highlights: [
      'Implemented backend services, DTO mappings, and REST endpoints in Java Spring Boot.',
      'Tuned PostgreSQL queries for specialist search filtering and appointment records.',
      'Collaborated through strict code reviews and functional QA fixes to earn PKWTT placement.',
    ],
    techStack: ['Java', 'Spring Boot', 'PostgreSQL', 'jQuery', 'Bootstrap'],
  },
  {
    id: 'proj-inkling',
    index: '04',
    title: 'Inkling Platform',
    subtitle: 'Hybrid Static-First Multi-Portfolio & Private Studio',
    category: 'Web Architecture',
    year: '2026',
    role: 'Architect & Maintainer',
    specLines: [
      'PUB   · Prerendered Nuxt 4 HTML (Zero DB)',
      'PRIV  · SSR Studio + HttpOnly Cookie Auth',
      'DATA  · Supabase RLS + Private Storage Bucket',
      'SYNC  · 24h GitHub Actions Anonymized JSON',
    ],
    shortDescription:
      'Strict boundary architecture combining statically prerendered public portfolios with a single-admin SSR research & maintenance workspace.',
    overview:
      'Designed to prove security-by-architecture on the web: every public route compiles to database-free HTML served from CDN, while private research notes, PDF/dataset attachments, and project maintenance tracking stay behind server-enforced auth guards and PostgreSQL RLS.',
    highlights: [
      'Zero Supabase SDK or runtime database calls on public routes (/, /engineering, /programmer, /personal).',
      '24-hour GitHub Actions pipeline emitting anonymized static JSON with atomic fallback protection.',
      'Single-admin private studio with short-lived Signed URLs and domain-allowlisted sandboxed embeds.',
    ],
    techStack: ['Nuxt 4', 'Vue 3', 'TypeScript', 'Supabase RLS', 'GitHub Actions', 'Vercel'],
    repoUrl: 'https://github.com/Qosam217',
  },
]

export const programmerEducation: TimelineItem[] = [
  {
    id: 'edu-uni',
    period: '2020 — 2024',
    role: 'Nuclear Engineering',
    organization: 'Universitas Gadjah Mada',
    location: 'Yogyakarta, Indonesia',
    summary:
      'Built a strong quantitative and computational foundation in reactor design, nuclear reactor analysis, thermal hydraulics, and process engineering. Proficient in Python and Monte Carlo simulations for system modeling, alongside applied expertise in radioisotopes, radiation safety, and measurement systems.',
    highlights: [
      'Research Assistant at Sustainable Energy Research Group.',
      'Laboratory Assistant at Programming Course.',
    ],
    tags: ['GPA 3.12/4.00', 'Monte Carlo Simulation', 'Computational Engineering', 'Nuclear Reactor Analysis', 'Process Engineering', 'Radiation Safety'],
  },
  {
    id: 'edu-sma',
    period: '2017 — 2020',
    role: 'Highschool Student',
    organization: 'SMA Negeri 2 Madiun',
    location: 'Madiun, Indonesia',
    summary: 'Foundational science and mathematics curriculum prior to undergraduate engineering study.',
    highlights: [],
  },
]
