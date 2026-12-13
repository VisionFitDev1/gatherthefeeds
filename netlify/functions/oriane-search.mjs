import { timingSafeEqual } from 'node:crypto'

const ORIANE_ENDPOINT = 'https://connect.oriane.xyz/rest/contents/search'

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a))
  const bufB = Buffer.from(String(b))
  if (bufA.length !== bufB.length) return false
  return timingSafeEqual(bufA, bufB)
}

const FOCUS_KEYWORDS = {
  full: 'full body workout',
  upper: 'upper body workout',
  lower: 'leg glute workout',
  core: 'core ab workout',
  push: 'push chest shoulder workout',
  pull: 'pull back bicep workout',
  chest: 'chest workout',
  back: 'back workout',
  shoulders: 'shoulder workout',
  arms: 'arm bicep tricep workout',
  glutes: 'glute workout',
  legs: 'leg workout',
  abs: 'abs core workout',
}

const WHERE_KEYWORDS = {
  'home-none': 'bodyweight',
  'home-db': 'dumbbell',
  gym: 'gym',
}

function buildPostUrl(platform, handle, platformId) {
  const cleanHandle = (handle || '').replace(/^@/, '')
  if (platform === 'tiktok') {
    return `https://www.tiktok.com/@${cleanHandle}/video/${platformId}`
  }
  if (platform === 'youtube') {
    return `https://www.youtube.com/shorts/${platformId}`
  }
  return `https://www.instagram.com/reel/${platformId}/`
}

function detectEquipment(text, where) {
  const lower = text.toLowerCase()
  const eq = new Set()
  if (/\bdumbbell|\bdb\b|dumbells?/.test(lower)) eq.add('Dumbbells')
  if (/\bbench\b|incline press|chest press/.test(lower)) eq.add('Bench')
  if (/\bbarbell|\bsmith machine\b/.test(lower)) eq.add('Barbell')
  if (/\bkettlebell|\bkb\b/.test(lower)) eq.add('Kettlebell')
  if (/\bcable\b|lat pulldown/.test(lower)) eq.add('Cables')
  if (eq.size === 0) {
    if (where === 'home-db') eq.add('Dumbbells')
    else eq.add('None')
  }
  return [...eq]
}

function detectGoals(text, fallbackFocus) {
  const lower = text.toLowerCase()
  const goals = new Set()
  if (/full\s*body/.test(lower)) goals.add('Full body')
  if (/\bchest\b|bench press|push[\s-]?up/.test(lower)) {
    goals.add('Chest')
    goals.add('Upper')
  }
  if (/\bback\b|\brow\b|pull[\s-]?up|lat\b/.test(lower)) {
    goals.add('Back')
    goals.add('Upper')
  }
  if (/shoulder|delt|lateral raise|overhead press/.test(lower)) {
    goals.add('Shoulders')
    goals.add('Upper')
  }
  if (/\barm|\bbicep|\btricep|\bcurl\b/.test(lower)) {
    goals.add('Arms')
    goals.add('Upper')
  }
  if (/glute|hip thrust|rdl/.test(lower)) {
    goals.add('Glutes')
    goals.add('Lower')
  }
  if (/\bleg|\bsquat|\blunge/.test(lower)) {
    goals.add('Legs')
    goals.add('Lower')
  }
  if (/\bcore\b|\babs?\b|plank|crunch/.test(lower)) goals.add('Core')

  if (goals.size === 0) {
    const labelMap = {
      full: 'Full body',
      upper: 'Upper',
      lower: 'Lower',
      core: 'Core',
      push: 'Upper',
      pull: 'Upper',
      chest: 'Chest',
      back: 'Back',
      shoulders: 'Shoulders',
      arms: 'Arms',
      glutes: 'Glutes',
      legs: 'Legs',
      abs: 'Core',
    }
    goals.add(labelMap[fallbackFocus] || 'Full body')
  }
  return [...goals].slice(0, 3)
}

function cleanLine(raw) {
  return raw
    .replace(/^(?:(?:[•·\-–—*✅🔥💪⚡👉▶️]+|\d+[.)\]])\s*)+/u, '')
    .replace(/\*{1,2}/g, '')
    .replace(/#\S+/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function extractAmountAndName(line) {
  const cleaned = cleanLine(line)
    .replace(/\s+(?:complete|repeat|perform|do\s+\d+\s*(?:rounds?|sets?|circuits?)|save\b|rest(?:\s*[:–-]?\s*\d|\s+(?:for|between|after)\b)).*$/i, '')
    .trim()
  if (!cleaned || cleaned.length < 3 || cleaned.length > 90) return null
  if (
    /^(save|follow|comment|link|dm|subscribe|like|share|complete|repeat|rest|warm[\s-]?up|cool[\s-]?down|workout:?|exercises?:?|wearing|outfit|shop)\b/i.test(
      cleaned,
    ) ||
    /^\d+\s*(?:[-–]\s*\d+\s*)?(?:sets?|rounds?|circuits?|min(?:ute)?s?|sec(?:ond)?s?)\b/i.test(cleaned) ||
    /\brest(?!-pause)\b/i.test(cleaned)
  ) {
    return null
  }

  // Pattern 1: "3x12 Squat" or "4 x 10 Dumbbell Press"
  let m = cleaned.match(/^(\d+)\s*[x×]\s*(\d+(?:[-–]\d+)?)\s+(.+)$/i)
  if (m) {
    const name = m[3].replace(/^[-–—:]\s*/, '').trim()
    const isQualifierOnly = /^(?:reps?|each(?:\s+side)?|per\s+side|sides?|sets?|rounds?|sec(?:onds?)?|min(?:utes?)?)$/i.test(name)
    if (!isQualifierOnly && name.length >= 3 && name.length <= 60) {
      return { name, amount: `x${m[2]}` }
    }
  }

  // Pattern 2: "Squat x10", "Squat 3x12", "Squat 10-12 reps", "Plank 45s", "Plank hold (30sec)", "Row x10/side"
  const normalizedForAmount = cleaned.replace(
    /\s*\(([^()]+)\)\s*$/,
    (_, inner) => ` ${inner.trim()}`,
  )
  m = normalizedForAmount.match(
    /^(.+?)\s*[-–—:,]?\s*(?:(\d+)\s*[x×]\s*)?(\d+(?:[-–]\d+)?\s*(?:sec(?:onds?)?|s\b|reps?\b|\/\s*side\b|each(?:\s+side)?\b|per\s+side\b)|[x×]\s*\d+(?:[-–]\d+)?(?:\s*(?:\/\s*side\b|each(?:\s+side)?\b|per\s+side\b))?)$/i,
  )
  if (m) {
    const name = m[1].replace(/[-–—:,]\s*$/, '').trim()
    let amount = m[3].trim()
    if (/^\d+\s*sec(?:onds?)?$/i.test(amount)) {
      amount = amount.replace(/\s*sec(?:onds?)?$/i, 's')
    } else if (/^\d+\s*s$/i.test(amount)) {
      amount = amount.replace(/\s*s$/i, 's')
    } else if (/(?:\/\s*side|each(?:\s+side)?|per\s+side)\b/i.test(amount)) {
      const numMatch = amount.match(/(\d+(?:[-–]\d+)?)/)
      if (numMatch) amount = `x${numMatch[1]}/side`
    }
    if (name.length >= 3 && name.length <= 60) {
      return { name, amount }
    }
  }

  // Pattern 3: Numbered or bulleted exercise name without explicit count
  if (/^[•·\-–—*✅🔥💪\d]/.test(line.trim())) {
    const hasExerciseWord =
      /(squat|lunge|press|row|curl|fly|raise|extension|plank|crunch|deadlift|rdl|thrust|bridge|push[\s-]?up|pull[\s-]?up|dip|swing|snatch|thruster|burpee|step[\s-]?up|kickback|march|halo|twist|hold|stretch|pullover|shrug|goblet|clean|split squat)/i.test(
        cleaned,
      )
    if (hasExerciseWord && cleaned.length <= 55) {
      return { name: cleaned, amount: 'x10' }
    }
  }

  return null
}

function parseRounds(text) {
  const m =
    text.match(/(\d+)\s*(?:[-–]\s*\d+\s*)?(?:rounds?|circuits?|sets?)/i) ||
    text.match(/(\d+)\s*[x×]\s*(?:through|total)\b/i) ||
    text.match(/(?:repeat|do)\s+(\d+)\s*[x×](?!\s*\d)/i)
  if (m) {
    const n = Number(m[1])
    if (n >= 1 && n <= 6) return n
  }
  return 3
}

function parseMinutes(text, moveCount, rounds) {
  const m = text.match(/\b(\d{1,2})\s*(?:min(?:ute)?s?)\b/i)
  if (m) {
    const n = Number(m[1])
    if (n >= 2 && n <= 60) return { estMinutes: n, minutesFromCreator: true }
  }
  return {
    estMinutes: Math.max(5, Math.min(30, Math.round(moveCount * rounds * 1.1))),
    minutesFromCreator: false,
  }
}

function deriveTitle(caption, goals, handle) {
  const firstLine = (caption || '')
    .split(/\r?\n|•/)
    .map((s) => s.replace(/#\S+/g, '').replace(/[^\w\s&\-–—'+/]/gu, '').trim())
    .find((s) => s.length >= 6 && s.length <= 54)
  if (firstLine) return firstLine
  return `${goals[0] || 'Full Body'} Workout by @${handle}`
}

function deriveCaptionQuote(caption) {
  const cleaned = (caption || '')
    .replace(/#\S+/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  if (!cleaned) return undefined
  return cleaned.length > 140 ? `${cleaned.slice(0, 137)}…` : cleaned
}

function parseOrianeItemToPlan(item, opts) {
  const caption = item.caption || ''
  const onScreen = item.media?.[0]?.onScreenText || ''
  const combined = `${caption}\n${onScreen}`

  const lines = combined
    .split(/\r?\n|(?=[•·])/)
    .map((l) => l.trim())
    .filter(Boolean)

  const moves = []
  const seen = new Set()
  for (const line of lines) {
    const parsed = extractAmountAndName(line)
    if (parsed && !seen.has(parsed.name.toLowerCase())) {
      seen.add(parsed.name.toLowerCase())
      moves.push(parsed)
    }
    if (moves.length >= 8) break
  }

  if (moves.length < 2) return null

  const rounds = parseRounds(combined)
  const { estMinutes, minutesFromCreator } = parseMinutes(combined, moves.length, rounds)
  const equipment = detectEquipment(combined, opts.where)
  const goals = detectGoals(combined, opts.focus)
  const handle = (item.profileHandle || 'creator').replace(/^@/, '')
  const platform = ['instagram', 'tiktok', 'youtube'].includes(item.platform)
    ? item.platform
    : 'instagram'
  const timedCount = moves.filter((m) => /\d+\s*s(?:ec)?\b/i.test(m.amount)).length
  const kind = timedCount >= Math.ceil(moves.length / 2) ? 'timed' : 'reps'
  const followers = Number(item.profileFollowersCount) || 0

  return {
    id: item.id,
    platform,
    url: buildPostUrl(platform, handle, item.platformId),
    creatorHandle: handle,
    creatorName: item.profileDisplayName || `@${handle}`,
    avatar: item.profilePictureUrl || null,
    avatarUrl: item.profilePictureUrl || undefined,
    creatorFollowers: followers ? { [platform]: followers } : undefined,
    creatorFollowersTotal: followers || undefined,
    title: deriveTitle(caption, goals, handle),
    thumb: item.thumbnailMediaUrl || '',
    views: Number(item.viewsCount) || 0,
    likes: Number(item.likesCount) || 0,
    publishedAt: item.publishedAt || new Date().toISOString(),
    kind,
    rounds,
    equipment,
    goals,
    moves,
    caption: caption || undefined,
    captionQuote: deriveCaptionQuote(caption),
    estMinutes,
    minutesFromCreator,
    liveSource: 'oriane',
  }
}

export async function handler(event) {
  const headers = {
    'Content-Type': 'application/json',
    'Cache-Control': 'private, no-store',
  }

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' }
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: 'Method not allowed' }),
    }
  }

  if (String(process.env.ORIANE_ENABLED || '').trim().toLowerCase() !== 'true') {
    return {
      statusCode: 503,
      headers,
      body: JSON.stringify({
        error: 'Live Oriane search is currently paused.',
        code: 'ORIANE_DISABLED',
      }),
    }
  }

  const requiredCode = (process.env.ORIANE_ACCESS_CODE || '').trim()
  if (requiredCode) {
    const headerKey = Object.keys(event.headers || {}).find(
      (k) => k.toLowerCase() === 'x-oriane-passcode',
    )
    const providedCode = String(
      (headerKey ? event.headers[headerKey] : '') || '',
    ).trim()
    if (!providedCode || !safeEqual(providedCode, requiredCode)) {
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({
          error: 'Team passcode required for live Oriane search.',
          code: 'PASSCODE_REQUIRED',
        }),
      }
    }
  }

  const apiKey = process.env.ORIANE_API_KEY
  if (!apiKey) {
    return {
      statusCode: 503,
      headers,
      body: JSON.stringify({ error: 'ORIANE_API_KEY is not configured on the server.' }),
    }
  }

  let body = {}
  try {
    body = event.body ? JSON.parse(event.body) : {}
  } catch {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: 'Invalid JSON request body' }),
    }
  }

  const rawQuery = typeof body.query === 'string' ? body.query.trim() : ''
  const focus = typeof body.focus === 'string' ? body.focus : 'full'
  const where = typeof body.where === 'string' ? body.where : 'home-db'
  const limit = Math.min(Math.max(Number(body.limit) || 10, 1), 15)

  let searchPhrase = rawQuery
  if (!searchPhrase) {
    const focusTerm = FOCUS_KEYWORDS[focus] || 'full body workout'
    const eqTerm = WHERE_KEYWORDS[where] || ''
    searchPhrase = eqTerm && !focusTerm.includes(eqTerm) ? `${eqTerm} ${focusTerm}` : focusTerm
  } else if (!/workout|exercise|training|routine|pilates|yoga|mobility|stretch/i.test(searchPhrase)) {
    searchPhrase = `${searchPhrase} workout`
  }

  const payload = {
    operator: 'and',
    filters: {
      format: { includes: ['video'] },
      hasCaption: true,
      caption: {
        includesFuzzy: {
          values: [searchPhrase],
          operator: 'and',
        },
      },
    },
    queries: [
      {
        operator: 'or',
        filters: {
          caption: {
            includesFuzzy: {
              values: ['reps', 'rounds', 'sets', 'x10', 'x12', 'x15'],
              operator: 'or',
            },
          },
        },
      },
    ],
  }

  try {
    const url = `${ORIANE_ENDPOINT}?projection=default&limit=${limit}&sort=viewsCount:desc`
    const resp = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })

    if (!resp.ok) {
      const errText = await resp.text().catch(() => '')
      return {
        statusCode: resp.status,
        headers,
        body: JSON.stringify({
          error: `Oriane API returned ${resp.status}`,
          details: errText.slice(0, 300),
        }),
      }
    }

    const json = await resp.json()
    const results = json?.data?.results || []
    const parsed = results
      .map((item) => parseOrianeItemToPlan(item, { focus, where }))
      .filter(Boolean)
      .sort((a, b) => (b.views || 0) - (a.views || 0))

    // Deduplicate so one creator doesn't flood the results
    const creatorCounts = new Map()
    const plans = []
    for (const plan of parsed) {
      const count = creatorCounts.get(plan.creatorHandle) || 0
      if (count >= 2) continue
      creatorCounts.set(plan.creatorHandle, count + 1)
      plans.push(plan)
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        plans,
        query: searchPhrase,
        totalMatches: json?.metadata?.pagination?.totalCount ?? results.length,
        scanned: results.length,
      }),
    }
  } catch (err) {
    return {
      statusCode: 502,
      headers,
      body: JSON.stringify({
        error: 'Failed to reach Oriane API',
        details: err instanceof Error ? err.message : String(err),
      }),
    }
  }
}
