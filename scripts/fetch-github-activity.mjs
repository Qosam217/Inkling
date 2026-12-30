import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const GRAPHQL_ENDPOINT = 'https://api.github.com/graphql'

const GRAPHQL_QUERY = `
query($username: String!) {
  user(login: $username) {
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      totalPullRequestReviewContributions
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
      commitContributionsByRepository(maxRepositories: 100) {
        repository {
          name
          nameWithOwner
          owner {
            login
          }
        }
        contributions {
          totalCount
        }
      }
    }
  }
}
`

const LEVEL_MAP = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
}

export function parseCsvList(raw) {
  return String(raw || '')
    .split(',')
    .map((v) => v.trim().toLowerCase())
    .filter(Boolean)
}

export function parseCategoryMap(raw) {
  if (!raw || !String(raw).trim()) return {}
  try {
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    const normalized = {}
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === 'string' && value.trim()) {
        normalized[key.trim().toLowerCase()] = value.trim()
      }
    }
    return normalized
  } catch {
    return {}
  }
}

export function computeStreaks(days) {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date))
  let longest = 0
  let running = 0
  let activeDays = 0

  for (const day of sorted) {
    if (day.count > 0) {
      activeDays += 1
      running += 1
      if (running > longest) longest = running
    } else {
      running = 0
    }
  }

  let current = 0
  for (let i = sorted.length - 1; i >= 0; i -= 1) {
    const d = sorted[i]
    if (i === sorted.length - 1 && d.count === 0) {
      // Allow today to still have 0 contributions without prematurely breaking yesterday's streak
      continue
    }
    if (d.count > 0) {
      current += 1
    } else {
      break
    }
  }

  const ratio = sorted.length > 0 ? Number((activeDays / sorted.length).toFixed(2)) : 0
  return {
    current_streak_days: current,
    longest_streak_days: longest,
    active_days_ratio: ratio,
  }
}

/**
 * Strictly strips all repository names, URLs, commit messages, branches, and file lists.
 * Returns only anonymized aggregate metrics and category percentages.
 */
export function sanitizeAndAggregate(graphqlData, options = {}) {
  const username = options.username || 'Qosam217'
  const excludedOrgs = new Set(parseCsvList(options.excludedOrgs))
  const excludedRepos = new Set(parseCsvList(options.excludedRepos))
  const categoryMap = typeof options.categoryMap === 'string'
    ? parseCategoryMap(options.categoryMap)
    : (options.categoryMap || {})

  const collection = graphqlData?.data?.user?.contributionsCollection
  if (!collection || !collection.contributionCalendar) {
    throw new Error('Malformed GitHub GraphQL response: missing contributionsCollection')
  }

  const calendar = collection.contributionCalendar
  const daily_contributions = []

  for (const week of calendar.weeks || []) {
    for (const day of week.contributionDays || []) {
      const count = Math.max(0, Number(day.contributionCount) || 0)
      const level = typeof day.contributionLevel === 'string'
        ? (LEVEL_MAP[day.contributionLevel] ?? (count > 0 ? 1 : 0))
        : (count === 0 ? 0 : Math.min(4, Math.ceil(count / 3)))
      daily_contributions.push({
        date: String(day.date),
        count,
        level,
      })
    }
  }

  const trimmedDays = daily_contributions.slice(-365)
  const streaks = computeStreaks(trimmedDays)

  const categoryTotals = new Map()
  for (const entry of collection.commitContributionsByRepository || []) {
    const repoName = String(entry?.repository?.name || '').toLowerCase()
    const nameWithOwner = String(entry?.repository?.nameWithOwner || '').toLowerCase()
    const ownerLogin = String(entry?.repository?.owner?.login || '').toLowerCase()

    if (excludedOrgs.has(ownerLogin) || excludedRepos.has(repoName) || excludedRepos.has(nameWithOwner)) {
      continue
    }

    const count = Math.max(0, Number(entry?.contributions?.totalCount) || 0)
    if (count === 0) continue

    const category = categoryMap[nameWithOwner] || categoryMap[repoName] || 'Other Personal Projects'
    categoryTotals.set(category, (categoryTotals.get(category) || 0) + count)
  }

  const totalCategorized = Array.from(categoryTotals.values()).reduce((sum, v) => sum + v, 0)
  const domain_distribution = totalCategorized > 0
    ? Array.from(categoryTotals.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([category, count]) => ({
          category,
          percentage: Math.round((count / totalCategorized) * 100),
        }))
        .filter((item) => item.percentage > 0)
    : [{ category: 'Other Personal Projects', percentage: 100 }]

  // Adjust rounding drift so displayed percentages sum cleanly to 100
  const pctSum = domain_distribution.reduce((sum, item) => sum + item.percentage, 0)
  if (domain_distribution.length > 0 && pctSum !== 100) {
    domain_distribution[0].percentage = Math.max(0, domain_distribution[0].percentage + (100 - pctSum))
  }

  return {
    username,
    last_updated: options.now || new Date().toISOString(),
    is_fallback_seed: false,
    summary: {
      total_contributions_last_365d: Math.max(0, Number(calendar.totalContributions) || 0),
      ...streaks,
    },
    daily_contributions: trimmedDays,
    domain_distribution,
    activity_breakdown: {
      commits: Math.max(0, Number(collection.totalCommitContributions) || 0),
      pull_requests: Math.max(0, Number(collection.totalPullRequestContributions) || 0),
      issues: Math.max(0, Number(collection.totalIssueContributions) || 0),
      code_reviews: Math.max(0, Number(collection.totalPullRequestReviewContributions) || 0),
    },
  }
}

export function validateSnapshot(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return false
  if (typeof snapshot.username !== 'string' || !snapshot.username.trim()) return false
  if (typeof snapshot.last_updated !== 'string' || Number.isNaN(Date.parse(snapshot.last_updated))) return false
  if (!snapshot.summary || typeof snapshot.summary.total_contributions_last_365d !== 'number') return false
  if (snapshot.summary.total_contributions_last_365d < 0) return false
  if (!Array.isArray(snapshot.daily_contributions) || snapshot.daily_contributions.length === 0) return false
  if (!Array.isArray(snapshot.domain_distribution) || snapshot.domain_distribution.length === 0) return false
  if (!snapshot.activity_breakdown || typeof snapshot.activity_breakdown.commits !== 'number') return false

  for (const day of snapshot.daily_contributions) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day.date)) return false
    if (typeof day.count !== 'number' || day.count < 0) return false
    if (typeof day.level !== 'number' || day.level < 0 || day.level > 4) return false
  }

  return true
}

function hasValidExistingSnapshot(filePath) {
  try {
    if (!fs.existsSync(filePath)) return false
    const existing = JSON.parse(fs.readFileSync(filePath, 'utf8'))
    return validateSnapshot(existing)
  } catch {
    return false
  }
}

export function writeSnapshotAtomic(filePath, snapshot) {
  if (!validateSnapshot(snapshot)) {
    throw new Error('Refusing to write invalid GitHub activity snapshot')
  }
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  const tmpPath = `${filePath}.tmp`
  fs.writeFileSync(tmpPath, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8')
  fs.renameSync(tmpPath, filePath)
}

async function runCli() {
  const token = process.env.GH_STATS_TOKEN || ''
  const username = process.env.GITHUB_USERNAME || 'Qosam217'
  const outputPath = path.resolve(process.env.OUTPUT_PATH || 'public/data/github-activity.json')

  if (!token) {
    if (hasValidExistingSnapshot(outputPath)) {
      console.warn(`[github-activity] GH_STATS_TOKEN not set; preserving existing snapshot at ${outputPath}`)
      return
    }
    console.warn(`[github-activity] GH_STATS_TOKEN not set and no existing snapshot found at ${outputPath}`)
    process.exitCode = 1
    return
  }

  try {
    const response = await fetch(GRAPHQL_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'User-Agent': 'inkling-portfolio-activity-sync',
      },
      body: JSON.stringify({
        query: GRAPHQL_QUERY,
        variables: { username },
      }),
    })

    if (!response.ok) {
      throw new Error(`GitHub API HTTP ${response.status}`)
    }

    const payload = await response.json()
    if (Array.isArray(payload.errors) && payload.errors.length > 0) {
      throw new Error(`GitHub GraphQL errors: ${payload.errors.map((e) => e.message).join('; ')}`)
    }

    const snapshot = sanitizeAndAggregate(payload, {
      username,
      excludedOrgs: process.env.EXCLUDED_ORGS,
      excludedRepos: process.env.EXCLUDED_REPOS,
      categoryMap: process.env.REPO_CATEGORY_MAP,
    })

    writeSnapshotAtomic(outputPath, snapshot)
    console.log(`[github-activity] Updated ${outputPath} (${snapshot.summary.total_contributions_last_365d} contributions)`)
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error)
    if (hasValidExistingSnapshot(outputPath)) {
      console.warn(`[github-activity] Fetch failed (${msg}); preserving existing snapshot at ${outputPath}`)
      return
    }
    console.error(`[github-activity] Fetch failed (${msg}) and no valid fallback snapshot exists`)
    process.exitCode = 1
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  runCli()
}
