import assert from 'node:assert/strict'
import test from 'node:test'
import { computeStreaks, sanitizeAndAggregate, validateSnapshot } from '../scripts/fetch-github-activity.mjs'

test('computeStreaks handles current, longest, and active ratio correctly', () => {
  const days = [
    { date: '2026-12-25', count: 2, level: 1 },
    { date: '2026-12-26', count: 5, level: 2 },
    { date: '2026-12-27', count: 0, level: 0 },
    { date: '2026-12-28', count: 3, level: 2 },
    { date: '2026-12-29', count: 4, level: 2 },
    { date: '2026-12-30', count: 0, level: 0 },
  ]
  const res = computeStreaks(days)
  assert.equal(res.longest_streak_days, 2)
  assert.equal(res.current_streak_days, 2)
  assert.equal(res.active_days_ratio, 0.67)
})

test('sanitizeAndAggregate strips private repo names, excludes orgs, and validates schema', () => {
  const mockGraphql = {
    data: {
      user: {
        contributionsCollection: {
          totalCommitContributions: 42,
          totalPullRequestContributions: 5,
          totalIssueContributions: 2,
          totalPullRequestReviewContributions: 1,
          contributionCalendar: {
            totalContributions: 50,
            weeks: [
              {
                contributionDays: [
                  { date: '2026-12-29', contributionCount: 3, contributionLevel: 'SECOND_QUARTILE' },
                  { date: '2026-12-30', contributionCount: 7, contributionLevel: 'FOURTH_QUARTILE' },
                ],
              },
            ],
          },
          commitContributionsByRepository: [
            {
              repository: { name: 'super-secret-work-repo', nameWithOwner: 'secret-corp/super-secret-work-repo', owner: { login: 'secret-corp' } },
              contributions: { totalCount: 999 },
            },
            {
              repository: { name: 'private-web-app', nameWithOwner: 'Qosam217/private-web-app', owner: { login: 'Qosam217' } },
              contributions: { totalCount: 30 },
            },
            {
              repository: { name: 'private-mc-sim', nameWithOwner: 'Qosam217/private-mc-sim', owner: { login: 'Qosam217' } },
              contributions: { totalCount: 10 },
            },
          ],
        },
      },
    },
  }

  const snapshot = sanitizeAndAggregate(mockGraphql, {
    username: 'Qosam217',
    excludedOrgs: 'secret-corp',
    categoryMap: { 'private-web-app': 'Web & Fullstack', 'private-mc-sim': 'Engineering & Python' },
    now: '2026-12-30T00:00:00Z',
  })

  assert.equal(validateSnapshot(snapshot), true)
  const serialized = JSON.stringify(snapshot)
  assert.equal(serialized.includes('super-secret-work-repo'), false)
  assert.equal(serialized.includes('secret-corp'), false)
  assert.equal(serialized.includes('private-web-app'), false)
  assert.equal(serialized.includes('private-mc-sim'), false)
  assert.deepEqual(snapshot.domain_distribution, [
    { category: 'Web & Fullstack', percentage: 75 },
    { category: 'Engineering & Python', percentage: 25 },
  ])
})

test('embed allowlist rejects non-HTTPS, credentials, and lookalike domains', async () => {
  const { validateEmbedUrl, parseEmbedAllowlist } = await import('../server/utils/embed-allowlist.ts')
  const allowlist = parseEmbedAllowlist('observablehq.com,public.tableau.com')

  assert.equal(validateEmbedUrl('https://observablehq.com/embed/@user/chart', allowlist).ok, true)
  assert.equal(validateEmbedUrl('https://sub.observablehq.com/view', allowlist).ok, true)
  assert.equal(validateEmbedUrl('http://observablehq.com/embed', allowlist).ok, false)
  assert.equal(validateEmbedUrl('javascript:alert(1)', allowlist).ok, false)
  assert.equal(validateEmbedUrl('data:text/html,<script>alert(1)</script>', allowlist).ok, false)
  assert.equal(validateEmbedUrl('https://observablehq.com.evil.com/x', allowlist).ok, false)
  assert.equal(validateEmbedUrl('https://user:pass@observablehq.com/x', allowlist).ok, false)
})

test('attachment sanitization strips traversal and enforces MIME/extension allowlist', async () => {
  const { sanitizeFilename, validateAttachmentFile, clampSignedUrlTtl } = await import('../server/utils/attachments.ts')

  assert.equal(sanitizeFilename('../../etc/passwd'), 'passwd')
  assert.equal(sanitizeFilename('..\\evil\\report 01.pdf'), 'report-01.pdf')
  assert.equal(validateAttachmentFile({ filename: 'paper.pdf', mimeType: 'application/pdf', sizeBytes: 1024 }).ok, true)
  assert.equal(validateAttachmentFile({ filename: 'run.parquet', mimeType: 'application/octet-stream', sizeBytes: 2048 }).ok, true)
  assert.equal(validateAttachmentFile({ filename: 'shell.exe', mimeType: 'application/octet-stream', sizeBytes: 100 }).ok, false)
  assert.equal(validateAttachmentFile({ filename: 'huge.pdf', mimeType: 'application/pdf', sizeBytes: 60_000_000 }).ok, false)
  assert.equal(clampSignedUrlTtl(10), 60)
  assert.equal(clampSignedUrlTtl(9999), 300)
  assert.equal(clampSignedUrlTtl(180), 180)
})
