export interface SocialLink {
  id: 'github' | 'linkedin' | 'email'
  label: string
  href: string
}

export interface ProfileMetric {
  value: string
  label: string
}

export interface PortfolioProfile {
  name: string
  firstName: string
  lastName: string
  eyebrow: string
  tagline: string
  summary: string[]
  location: string
  portrait?: string
  portraitAlt?: string
  portraitCaption?: string
  email: string
  resumeUrl?: string
  resumeLabel?: string
  primaryCtaLabel?: string
  metrics: ProfileMetric[]
  socials: SocialLink[]
}

export interface TimelineItem {
  id: string
  period: string
  role: string
  organization: string
  location: string
  summary: string
  highlights: string[]
  tags?: string[]
}

export interface ProjectItem {
  id: string
  index: string
  title: string
  subtitle: string
  category: string
  year: string
  role: string
  image?: string
  videoType?: 'local' | 'embed'
  videoUrl?: string
  videoDuration?: string
  specLines?: string[]
  shortDescription: string
  overview: string
  highlights: string[]
  techStack: string[]
  liveUrl?: string
  repoUrl?: string
}

export interface TrackCard {
  index: string
  to: '/engineering' | '/programmer' | '/personal'
  label: string
  title: string
  description: string
  focus: string[]
}

export interface SidebarNavItem {
  id: string
  label: string
  icon: 'User' | 'Briefcase' | 'FolderKanban' | 'GraduationCap' | 'Atom' | 'Activity' | 'BookOpen' | 'Sparkles'
}

export interface ReadingNote {
  id: string
  title: string
  author: string
  category: string
  year: string
  status: 'Reading' | 'Finished' | 'Reference'
  takeaway: string
}

export interface CreativeWork {
  id: string
  index: string
  title: string
  medium: string
  year: string
  description: string
  tools: string[]
}

export interface GithubContributionDay {
  date: string
  count: number
  level: 0 | 1 | 2 | 3 | 4
}

export interface GithubDomainDistribution {
  category: string
  percentage: number
}

export interface GithubActivitySnapshot {
  username: string
  last_updated: string
  is_fallback_seed?: boolean
  summary: {
    total_contributions_last_365d: number
    current_streak_days: number
    longest_streak_days: number
    active_days_ratio: number
  }
  daily_contributions: GithubContributionDay[]
  domain_distribution: GithubDomainDistribution[]
  activity_breakdown: {
    commits: number
    pull_requests: number
    issues: number
    code_reviews: number
  }
}
