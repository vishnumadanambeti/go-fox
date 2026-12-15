import type { Env } from './db'
import { uid, nowIso, insertRow } from './db'

export type CopilotAction = {
  type: 'created' | 'updated' | 'deleted'
  entity: 'task' | 'contact' | 'deal'
  id: string
  title: string
  details?: Record<string, any>
}

export type CopilotResponse = {
  reply: string
  sources: { label: string; href: string }[]
  action?: CopilotAction
}

function money(amount: number, currency = 'USD'): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount)
  } catch {
    return `$${amount.toLocaleString()}`
  }
}

export async function generateSmartCrmReply(
  env: Env,
  user: { id: string; org_id: string; org_name: string; name: string; role: string; currency: string },
  query: string
): Promise<CopilotResponse> {
  const q = query.trim()
  const lower = q.toLowerCase()
  const currency = user.currency || 'USD'
  const sources: { label: string; href: string }[] = []

  // =============================================================
  // MUTATION INTENT 1: CREATE (Tasks, Contacts, Deals)
  // =============================================================
  if (/^(?:create|add|new|schedule)\s+(?:a\s+)?(task|todo|action|contact|lead|person|deal|opportunity)\b/i.test(lower)) {
    // 1A. CREATE TASK
    if (/^(?:create|add|new|schedule)\s+(?:a\s+)?(task|todo|action)\b/i.test(lower)) {
      let rawDetails = q.replace(/^(?:create|add|new|schedule)\s+(?:a\s+)?(?:task|todo|action)\s*(?::|to|for)?\s*/i, '').trim()
      if (!rawDetails) rawDetails = 'Follow up with priority client'

      // Detect Priority
      let priority = 'medium'
      if (/\b(?:urgent|critical|p0|asap)\b/i.test(rawDetails)) priority = 'urgent'
      else if (/\b(?:high|important|p1)\b/i.test(rawDetails)) priority = 'high'
      else if (/\b(?:low|minor|p3)\b/i.test(rawDetails)) priority = 'low'

      // Detect Activity Type
      let type = 'task'
      if (/\b(?:call|phone|ring)\b/i.test(rawDetails)) type = 'call'
      else if (/\b(?:meeting|meet|demo|zoom|sync)\b/i.test(rawDetails)) type = 'meeting'
      else if (/\b(?:email|mail|message|outreach)\b/i.test(rawDetails)) type = 'email'

      // Detect Due Date
      let dueDate = new Date(Date.now() + 24 * 3600 * 1000).toISOString() // default tomorrow
      if (/\b(?:today|tonight)\b/i.test(rawDetails)) {
        dueDate = new Date().toISOString()
      } else if (/\b(?:next week|monday)\b/i.test(rawDetails)) {
        dueDate = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString()
      }

      // Clean title
      let cleanTitle = rawDetails
        .replace(/\b(?:priority\s+(?:urgent|high|medium|low)|urgent|high priority|due\s+\w+|tomorrow|today|next week)\b/gi, '')
        .replace(/\s{2,}/g, ' ')
        .trim()
      if (!cleanTitle) cleanTitle = rawDetails

      const taskId = uid()
      const now = nowIso()
      await insertRow(env, 'tasks', {
        id: taskId,
        org_id: user.org_id,
        title: cleanTitle,
        description: `Created automatically by GoFox AI Copilot on behalf of ${user.name}`,
        type,
        priority,
        status: 'open',
        owner_id: user.id,
        assignee_id: user.id,
        due_date: dueDate,
        created_at: now,
        updated_at: now,
      })

      sources.push({ label: 'Open Tasks Board', href: '/sales/tasks' })
      return {
        reply: `### ✅ Task Created Successfully

I have scheduled your new action item in the workspace:
• **Title:** **${cleanTitle}**
• **Priority:** **${priority.toUpperCase()}**
• **Type:** **${type.toUpperCase()}**
• **Assignee:** **${user.name}**
• **Due Date:** ${new Date(dueDate).toLocaleDateString()}

The task is live and visible on your [Tasks Board](/sales/tasks).`,
        sources,
        action: {
          type: 'created',
          entity: 'task',
          id: taskId,
          title: cleanTitle,
          details: { priority, type, due_date: dueDate },
        },
      }
    }

    // 1B. CREATE CONTACT
    if (/^(?:create|add|new)\s+(?:a\s+)?(contact|lead|person)\b/i.test(lower)) {
      const rawText = q.replace(/^(?:create|add|new)\s+(?:a\s+)?(?:contact|lead|person)\s*(?::|for)?\s*/i, '').trim()
      const emailMatch = rawText.match(/[\w.-]+@[\w.-]+\.\w+/)
      const phoneMatch = rawText.match(/(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/)

      let cleaned = rawText
      if (emailMatch) cleaned = cleaned.replace(emailMatch[0], '')
      if (phoneMatch) cleaned = cleaned.replace(phoneMatch[0], '')
      cleaned = cleaned.trim()

      const nameTokens = cleaned.split(/\s+/).filter(Boolean)
      const firstName = nameTokens[0] || 'New'
      const lastName = nameTokens.slice(1).join(' ') || 'Contact'
      const email = emailMatch ? emailMatch[0].toLowerCase() : `${firstName.toLowerCase()}@example.com`
      const phone = phoneMatch ? phoneMatch[0] : null

      const contactId = uid()
      const now = nowIso()
      await insertRow(env, 'contacts', {
        id: contactId,
        org_id: user.org_id,
        first_name: firstName,
        last_name: lastName,
        email,
        phone,
        owner_id: user.id,
        score: 50,
        created_at: now,
        updated_at: now,
      })

      sources.push({ label: 'View Contact 360°', href: `/contacts/${contactId}` })
      sources.push({ label: 'All Contacts', href: '/contacts' })
      return {
        reply: `### ✅ Contact Registered Successfully

I created a new record in your contact directory:
• **Full Name:** **${firstName} ${lastName}**
• **Email Address:** **${email}**
• **Phone:** ${phone || 'Not specified'}
• **Lead Score:** **50/100**
• **Owner:** **${user.name}**

View this record on the [Contacts Directory](/contacts) or open [Contact 360°](/contacts/${contactId}).`,
        sources,
        action: {
          type: 'created',
          entity: 'contact',
          id: contactId,
          title: `${firstName} ${lastName}`,
          details: { email, phone },
        },
      }
    }

    // 1C. CREATE DEAL
    if (/^(?:create|add|new)\s+(?:a\s+)?(deal|opportunity)\b/i.test(lower)) {
      const rawText = q.replace(/^(?:create|add|new)\s+(?:a\s+)?(?:deal|opportunity)\s*(?::|for)?\s*/i, '').trim()
      const numMatch = rawText.match(/\$?(\d[\d,]*)/)
      const dealValue = numMatch ? parseFloat(numMatch[1].replace(/,/g, '')) : 25000

      let dealTitle = rawText
        .replace(/\$?(\d[\d,]*)/, '')
        .replace(/\b(?:for|value|worth|deal)\b/gi, '')
        .trim()
      if (!dealTitle) dealTitle = `Enterprise Expansion ${money(dealValue, currency)}`

      const firstStage = await env.DB.prepare('SELECT id, pipeline_id FROM stages WHERE org_id = ? ORDER BY position ASC LIMIT 1')
        .bind(user.org_id)
        .first<{ id: string; pipeline_id: string }>()

      const dealId = uid()
      const now = nowIso()
      await insertRow(env, 'deals', {
        id: dealId,
        org_id: user.org_id,
        name: dealTitle,
        value: dealValue,
        currency,
        probability: 20,
        status: 'open',
        stage_id: firstStage?.id || null,
        pipeline_id: firstStage?.pipeline_id || null,
        owner_id: user.id,
        created_at: now,
        updated_at: now,
      })

      sources.push({ label: 'Open Pipeline Board', href: '/sales/deals' })
      return {
        reply: `### ✅ Deal Added to Pipeline

A new revenue opportunity has been entered into the active pipeline:
• **Deal Name:** **${dealTitle}**
• **Value:** **${money(dealValue, currency)}**
• **Initial Probability:** 20%
• **Status:** Active (Open)
• **Owner:** **${user.name}**

Inspect the opportunity on the [Pipeline Board](/sales/deals).`,
        sources,
        action: {
          type: 'created',
          entity: 'deal',
          id: dealId,
          title: dealTitle,
          details: { value: dealValue, currency },
        },
      }
    }
  }

  // =============================================================
  // MUTATION INTENT 2: UPDATE (Status, Stage, Completion)
  // =============================================================
  if (/\b(?:mark|update|set|complete|close)\b/i.test(lower) && /\b(?:completed|done|won|lost|open|in progress|priority|task|deal)\b/i.test(lower)) {
    // 2A. COMPLETE OR UPDATE TASK
    if (/\b(?:task|todo)\b/i.test(lower) || /\b(?:complete|finish|done)\b/i.test(lower)) {
      const searchTerm = q
        .replace(/^(?:mark|update|set|complete)\s+(?:task|todo)?\s*/i, '')
        .replace(/\b(?:as|to)?\s*(?:completed|done|finished|in progress|open|urgent|high)\b/gi, '')
        .replace(/[?!.]+$/, '')
        .trim()

      const matchTask = await env.DB.prepare(
        'SELECT id, title, status FROM tasks WHERE org_id = ? AND deleted_at IS NULL AND (title LIKE ? OR id = ?) ORDER BY updated_at DESC LIMIT 1'
      )
        .bind(user.org_id, `%${searchTerm || ''}%`, searchTerm)
        .first<{ id: string; title: string; status: string }>()

      if (matchTask) {
        const nextStatus = /\b(?:open|reopen)\b/i.test(lower) ? 'open' : 'completed'
        const now = nowIso()
        await env.DB.prepare('UPDATE tasks SET status = ?, completed_at = ?, updated_at = ? WHERE id = ? AND org_id = ?')
          .bind(nextStatus, nextStatus === 'completed' ? now : null, now, matchTask.id, user.org_id)
          .run()

        sources.push({ label: 'Tasks Board', href: '/sales/tasks' })
        return {
          reply: `### ✏️ Task Updated

• **Task:** **${matchTask.title}**
• **New Status:** **${nextStatus === 'completed' ? '✅ COMPLETED' : '🔵 OPEN'}**
• **Updated by:** **${user.name}**

Changes are synchronized with your [Tasks Manager](/sales/tasks).`,
          sources,
          action: {
            type: 'updated',
            entity: 'task',
            id: matchTask.id,
            title: matchTask.title,
            details: { status: nextStatus },
          },
        }
      }
    }

    // 2B. UPDATE DEAL STATUS (WON / LOST)
    if (/\b(?:deal|opportunity)\b/i.test(lower) && /\b(?:won|lost|open)\b/i.test(lower)) {
      const nextStatus = /\bwon\b/i.test(lower) ? 'won' : /\blost\b/i.test(lower) ? 'lost' : 'open'
      const searchTerm = q
        .replace(/^(?:mark|update|set)\s+(?:deal|opportunity)?\s*/i, '')
        .replace(/\b(?:as|to)?\s*(?:won|lost|open)\b/gi, '')
        .trim()

      const matchDeal = await env.DB.prepare(
        'SELECT id, name, value FROM deals WHERE org_id = ? AND deleted_at IS NULL AND (name LIKE ? OR id = ?) ORDER BY updated_at DESC LIMIT 1'
      )
        .bind(user.org_id, `%${searchTerm || ''}%`, searchTerm)
        .first<{ id: string; name: string; value: number }>()

      if (matchDeal) {
        const now = nowIso()
        await env.DB.prepare('UPDATE deals SET status = ?, updated_at = ? WHERE id = ? AND org_id = ?')
          .bind(nextStatus, now, matchDeal.id, user.org_id)
          .run()

        sources.push({ label: 'Pipeline Board', href: '/sales/deals' })
        return {
          reply: `### 🎯 Deal Status Updated

• **Opportunity:** **${matchDeal.name}** (${money(matchDeal.value, currency)})
• **New Status:** **${nextStatus.toUpperCase()}**
• **Updated by:** **${user.name}**

This adjustment is reflected in real-time on your [Pipeline Board](/sales/deals).`,
          sources,
          action: {
            type: 'updated',
            entity: 'deal',
            id: matchDeal.id,
            title: matchDeal.name,
            details: { status: nextStatus },
          },
        }
      }
    }
  }

  // =============================================================
  // MUTATION INTENT 3: DELETE (Tasks, Contacts, Deals)
  // =============================================================
  if (/^(?:delete|remove|trash|purge)\s+(?:a\s+)?(task|todo|contact|lead|deal|opportunity)\b/i.test(lower)) {
    const rawTarget = q.replace(/^(?:delete|remove|trash|purge)\s+(?:a\s+)?(?:task|todo|contact|lead|deal|opportunity)\s*(?::|for)?\s*/i, '').trim()
    const now = nowIso()

    // 3A. DELETE TASK
    if (/^(?:delete|remove|trash|purge)\s+(?:a\s+)?(task|todo)\b/i.test(lower)) {
      const match = await env.DB.prepare('SELECT id, title FROM tasks WHERE org_id = ? AND deleted_at IS NULL AND (title LIKE ? OR id = ?) ORDER BY updated_at DESC LIMIT 1')
        .bind(user.org_id, `%${rawTarget}%`, rawTarget)
        .first<{ id: string; title: string }>()

      if (match) {
        await env.DB.prepare('UPDATE tasks SET deleted_at = ? WHERE id = ? AND org_id = ?')
          .bind(now, match.id, user.org_id)
          .run()

        sources.push({ label: 'Tasks Board', href: '/sales/tasks' })
        return {
          reply: `### 🗑️ Task Removed

The task **"${match.title}"** was successfully soft-deleted from the workspace. It will no longer appear on your active boards.`,
          sources,
          action: {
            type: 'deleted',
            entity: 'task',
            id: match.id,
            title: match.title,
          },
        }
      }
    }

    // 3B. DELETE CONTACT
    if (/^(?:delete|remove|trash|purge)\s+(?:a\s+)?(contact|lead)\b/i.test(lower)) {
      const match = await env.DB.prepare('SELECT id, first_name, last_name, email FROM contacts WHERE org_id = ? AND deleted_at IS NULL AND (first_name LIKE ? OR last_name LIKE ? OR email LIKE ? OR id = ?) LIMIT 1')
        .bind(user.org_id, `%${rawTarget}%`, `%${rawTarget}%`, `%${rawTarget}%`, rawTarget)
        .first<{ id: string; first_name: string; last_name: string | null; email: string }>()

      if (match) {
        await env.DB.prepare('UPDATE contacts SET deleted_at = ? WHERE id = ? AND org_id = ?')
          .bind(now, match.id, user.org_id)
          .run()

        const fullName = `${match.first_name} ${match.last_name || ''}`.trim()
        sources.push({ label: 'Contacts Directory', href: '/contacts' })
        return {
          reply: `### 🗑️ Contact Deleted

The contact record for **${fullName}** (${match.email}) was removed from your active directory.`,
          sources,
          action: {
            type: 'deleted',
            entity: 'contact',
            id: match.id,
            title: fullName,
          },
        }
      }
    }

    // 3C. DELETE DEAL
    if (/^(?:delete|remove|trash|purge)\s+(?:a\s+)?(deal|opportunity)\b/i.test(lower)) {
      const match = await env.DB.prepare('SELECT id, name, value FROM deals WHERE org_id = ? AND deleted_at IS NULL AND (name LIKE ? OR id = ?) LIMIT 1')
        .bind(user.org_id, `%${rawTarget}%`, rawTarget)
        .first<{ id: string; name: string; value: number }>()

      if (match) {
        await env.DB.prepare('UPDATE deals SET deleted_at = ? WHERE id = ? AND org_id = ?')
          .bind(now, match.id, user.org_id)
          .run()

        sources.push({ label: 'Pipeline Board', href: '/sales/deals' })
        return {
          reply: `### 🗑️ Opportunity Removed

The deal **"${match.name}"** (${money(match.value, currency)}) was soft-deleted from the pipeline.`,
          sources,
          action: {
            type: 'deleted',
            entity: 'deal',
            id: match.id,
            title: match.name,
          },
        }
      }
    }
  }

  // =============================================================
  // READ-ONLY TELEMETRY & GENERAL QUERIES
  // =============================================================
  const [
    contactsCountRow,
    openDealsRow,
    wonDealsRow,
    lostDealsRow,
    topDealRow,
    tasksRows,
    ticketsRows,
    stagesRows,
    topRepsRows,
    companiesCountRow,
  ] = await Promise.all([
    env.DB.prepare('SELECT COUNT(*) AS total, SUM(CASE WHEN status = "active" THEN 1 ELSE 0 END) AS active, SUM(CASE WHEN email_opt_out = 1 THEN 1 ELSE 0 END) AS opt_out FROM contacts WHERE org_id = ? AND deleted_at IS NULL')
      .bind(user.org_id)
      .first<{ total: number; active: number; opt_out: number }>(),

    env.DB.prepare('SELECT COUNT(*) AS n, COALESCE(SUM(value), 0) AS total, COALESCE(SUM(value * probability / 100.0), 0) AS weighted FROM deals WHERE org_id = ? AND deleted_at IS NULL AND status = "open"')
      .bind(user.org_id)
      .first<{ n: number; total: number; weighted: number }>(),

    env.DB.prepare('SELECT COUNT(*) AS n, COALESCE(SUM(value), 0) AS total FROM deals WHERE org_id = ? AND deleted_at IS NULL AND status = "won"')
      .bind(user.org_id)
      .first<{ n: number; total: number }>(),

    env.DB.prepare('SELECT COUNT(*) AS n FROM deals WHERE org_id = ? AND deleted_at IS NULL AND status = "lost"')
      .bind(user.org_id)
      .first<{ n: number }>(),

    env.DB.prepare('SELECT d.id, d.name, d.value, c.name AS company FROM deals d LEFT JOIN companies c ON c.id = d.company_id WHERE d.org_id = ? AND d.deleted_at IS NULL ORDER BY d.value DESC LIMIT 1')
      .bind(user.org_id)
      .first<{ id: string; name: string; value: number; company: string | null }>(),

    env.DB.prepare('SELECT id, title, priority, status, due_date FROM tasks WHERE org_id = ? AND deleted_at IS NULL AND status IN ("open", "in_progress") AND assignee_id = ? ORDER BY CASE priority WHEN "urgent" THEN 1 WHEN "high" THEN 2 WHEN "medium" THEN 3 ELSE 4 END, due_date ASC LIMIT 5')
      .bind(user.org_id, user.id)
      .all<{ id: string; title: string; priority: string; status: string; due_date: string | null }>(),

    env.DB.prepare('SELECT COUNT(*) AS total, SUM(CASE WHEN priority IN ("urgent", "high") THEN 1 ELSE 0 END) AS high_priority FROM tickets WHERE org_id = ? AND deleted_at IS NULL AND status != "closed"')
      .bind(user.org_id)
      .first<{ total: number; high_priority: number }>(),

    env.DB.prepare('SELECT s.name, COUNT(d.id) AS deals, COALESCE(SUM(d.value), 0) AS value FROM stages s LEFT JOIN deals d ON d.stage_id = s.id AND d.org_id = s.org_id AND d.deleted_at IS NULL WHERE s.org_id = ? GROUP BY s.id ORDER BY s.position ASC')
      .bind(user.org_id)
      .all<{ name: string; deals: number; value: number }>(),

    env.DB.prepare('SELECT u.name, COUNT(d.id) AS won_count, COALESCE(SUM(d.value), 0) AS won_value FROM users u JOIN deals d ON d.owner_id = u.id AND d.status = "won" AND d.deleted_at IS NULL WHERE u.org_id = ? GROUP BY u.id ORDER BY won_value DESC LIMIT 3')
      .bind(user.org_id)
      .all<{ name: string; won_count: number; won_value: number }>(),

    env.DB.prepare('SELECT COUNT(*) AS total FROM companies WHERE org_id = ? AND deleted_at IS NULL')
      .bind(user.org_id)
      .first<{ total: number }>(),
  ])

  const contactsTotal = contactsCountRow?.total ?? 0
  const openDealsCount = openDealsRow?.n ?? 0
  const openPipelineVal = Number(openDealsRow?.total ?? 0)
  const weightedPipelineVal = Number(openDealsRow?.weighted ?? 0)
  const wonDealsCount = wonDealsRow?.n ?? 0
  const wonVal = Number(wonDealsRow?.total ?? 0)
  const lostDealsCount = lostDealsRow?.n ?? 0
  const totalDecided = wonDealsCount + lostDealsCount
  const winRate = totalDecided > 0 ? Math.round((wonDealsCount / totalDecided) * 100) : 0
  const myTasks = tasksRows.results ?? []
  const ticketsTotal = ticketsRows?.total ?? 0
  const ticketsUrgent = ticketsRows?.high_priority ?? 0
  const stageList = stagesRows.results ?? []
  const topReps = topRepsRows.results ?? []

  // Greetings
  if (/^(hi|hello|hey|greetings|who are you|what can you do|help|capabilities)\b/i.test(lower)) {
    sources.push({ label: 'Executive Workspace', href: '/' })
    sources.push({ label: 'Pipeline Board', href: '/sales/deals' })
    sources.push({ label: 'Contacts Directory', href: '/contacts' })
    sources.push({ label: 'Tasks Manager', href: '/sales/tasks' })

    const firstName = user.name ? user.name.split(' ')[0] : 'there'
    return {
      reply: `👋 Hello **${firstName}**! I am your **GoFox Executive AI Copilot**, connected live to **${user.org_name}**.

I can directly execute actions and telemetry across your revenue engine:
• ⚡ **Create, Update & Delete Actions:**
  - *"Create task Call Acme tomorrow at 3pm priority urgent"*
  - *"Create contact Sarah Connor sarah@sky.net"*
  - *"Create deal Enterprise License for $65,000"*
  - *"Mark task [title] as completed"*
  - *"Delete task [title]"*
• 📊 **Pipeline & Revenue Intelligence:** *"How is our pipeline looking?"*, *"What is our weighted forecast?"*
• 🏆 **Team Leaderboards & Reps:** *"Who is our top seller?"*, *"Show sales performance"*
• 🔍 **Instant Contact Discovery:** *"Find contact John"*, *"How many contacts do we have?"*
• ✉️ **Executive Email Generation:** *"Draft a follow-up email"*, *"Write an outreach pitch"*

Try asking me to perform an action or give you a briefing!`,
      sources,
    }
  }

  // Summary / Overview
  if (/\b(summary|overview|status|how are we doing|kpi|executive|health|metrics|dashboard)\b/i.test(lower)) {
    sources.push({ label: 'Executive Dashboard', href: '/' })
    sources.push({ label: 'Sales Reports', href: '/reports' })

    return {
      reply: `### 📈 Executive CRM Briefing · ${user.org_name}

Here is your high-level executive performance snapshot:
• **Contacts Database:** **${contactsTotal.toLocaleString()}** records registered
• **Open Pipeline Value:** **${money(openPipelineVal, currency)}** across **${openDealsCount}** opportunities
• **Weighted Forecast:** **${money(weightedPipelineVal, currency)}** (probability-adjusted)
• **Closed-Won Revenue:** **${money(wonVal, currency)}** (${wonDealsCount} closed deals)
• **Pipeline Win Rate:** **${winRate}%** conversion efficiency
• **Top Sales Producer:** ${topReps[0] ? `**${topReps[0].name}** (${money(topReps[0].won_value, currency)} won)` : 'Awaiting closed revenue'}
• **Pending User Tasks:** **${myTasks.length}** open action items
• **Customer Support Queue:** **${ticketsTotal}** open tickets (${ticketsUrgent} urgent)`,
      sources,
    }
  }

  // Sales / Deals / Pipeline
  if (/\b(deal|deals|pipeline|forecast|revenue|quota|stage|stages|sales|won|closed)\b/i.test(lower)) {
    sources.push({ label: 'Pipeline Board', href: '/sales/deals' })
    sources.push({ label: 'Sales Dashboard', href: '/sales' })

    let stageBreakdown = ''
    if (stageList.length > 0) {
      stageBreakdown = '\n\n**Current Stage Distribution:**\n' + stageList.map(
        (s) => `• **${s.name}:** ${s.deals} deals · ${money(s.value, currency)}`
      ).join('\n')
    }

    const bestDealText = topDealRow
      ? `• **Spotlight Best Deal:** **${topDealRow.name}** (${topDealRow.company || 'Enterprise'}) at **${money(topDealRow.value, currency)}**\n`
      : ''

    return {
      reply: `### 💼 Pipeline & Revenue Telemetry

• **Open Pipeline:** **${money(openPipelineVal, currency)}** (${openDealsCount} active deals)
• **Probability-Weighted:** **${money(weightedPipelineVal, currency)}** expected revenue
• **Closed-Won Revenue:** **${money(wonVal, currency)}** across **${wonDealsCount}** deals
• **Win Rate:** **${winRate}%**
${bestDealText}${stageBreakdown}`,
      sources,
    }
  }

  // Top Reps
  if (/\b(rep|reps|seller|sellers|top sales|leaderboard|team|who sold|who is top|performer)\b/i.test(lower)) {
    sources.push({ label: 'Sales Dashboard', href: '/sales' })

    if (!topReps.length) {
      return {
        reply: `### 🏆 Sales Team Leaderboard\n\nNo deals have been marked closed-won yet in this billing cycle. Open opportunities are actively tracked on the [Pipeline Board](/sales/deals).`,
        sources,
      }
    }

    const leaderboardText = topReps.map(
      (r, i) => `${i + 1}. **${r.name}** — **${r.won_count}** deals won · **${money(r.won_value, currency)}** total revenue`
    ).join('\n')

    return {
      reply: `### 🏆 Sales Team Leaderboard\n\n${leaderboardText}\n\nTop performer **${topReps[0].name}** leads the team in closed-won velocity.`,
      sources,
    }
  }

  // Specific Contact Query
  if (/\b(contact|contacts|lead|leads|customer|customers|person|people|who is|find)\b/i.test(lower)) {
    sources.push({ label: 'All Contacts', href: '/contacts' })

    const cleanQuery = q.replace(/^(who is|find|search for|look up|contact|lead)\s+/i, '').replace(/[?!.]+$/, '').trim()
    if (cleanQuery.length >= 2 && !/^(contacts|leads|all|how many|count)$/i.test(cleanQuery)) {
      const term = `%${cleanQuery}%`
      const matches = await env.DB.prepare(
        'SELECT c.id, c.first_name, c.last_name, c.email, c.phone, c.designation, co.name AS company FROM contacts c LEFT JOIN companies co ON co.id = c.company_id WHERE c.org_id = ? AND c.deleted_at IS NULL AND (c.first_name LIKE ? OR c.last_name LIKE ? OR c.email LIKE ? OR co.name LIKE ?) LIMIT 3'
      )
        .bind(user.org_id, term, term, term, term)
        .all<{ id: string; first_name: string; last_name: string | null; email: string; phone: string | null; designation: string | null; company: string | null }>()

      if (matches.results && matches.results.length > 0) {
        matches.results.forEach((m) => {
          sources.push({
            label: `${m.first_name} ${m.last_name || ''}`.trim(),
            href: `/contacts/${m.id}`,
          })
        })

        const recordsText = matches.results.map((c) => {
          const fullName = `${c.first_name} ${c.last_name || ''}`.trim()
          return `• **${fullName}** ${c.company ? `(${c.company})` : ''}
  - **Role:** ${c.designation || 'Specialist'}
  - **Email:** ${c.email}
  - **Phone:** ${c.phone || 'Not specified'}
  - [Open Contact 360° Profile](/contacts/${c.id})`
        }).join('\n\n')

        return {
          reply: `### 🎯 Contact Record Match\n\nI found **${matches.results.length}** contact(s) matching "${cleanQuery}":\n\n${recordsText}`,
          sources,
        }
      }
    }

    return {
      reply: `### 👥 Contact Telemetry\n\nYour workspace currently holds **${contactsTotal.toLocaleString()}** contacts in total.\n• **Active Directory:** ${contactsCountRow?.active ?? contactsTotal} active\n• **Email Opt-Outs:** ${contactsCountRow?.opt_out ?? 0}\n• **Associated Companies:** ${companiesCountRow?.total ?? 0}\n\nYou can search specific records by asking *"Find contact [Name]"* or create one by saying *"Create contact [Name] [Email]"*.`,
      sources,
    }
  }

  // Email Drafting
  if (/\b(draft|write|email|template|copy|pitch|message|outreach)\b/i.test(lower) || (/\bfollow.?up\b/i.test(lower) && /\b(email|draft|write|message)\b/i.test(lower))) {
    sources.push({ label: 'Email Studio', href: '/marketing/emails' })
    sources.push({ label: 'Template Builder', href: '/templates' })

    return {
      reply: `### ✉️ Executive Follow-Up Email Draft

**Subject:** Next steps regarding {{deal_name}} / ${user.org_name}

Hi {{first_name}},

Thank you for our productive conversation earlier. Based on our discussion, I've summarized the key objectives and how our solution aligns with your quarterly milestones:

1. **Streamlined Workflow & Automation:** Rapid integration with your existing stack.
2. **Transparent Performance Telemetry:** Real-time visibility into your pipeline velocity.
3. **Dedicated Enterprise Support:** Hands-on onboarding for your team.

Would you have 15 minutes this Thursday or Friday for a brief call to finalize our implementation plan?

Best regards,

**${user.name}**  
${user.role.toUpperCase()} · ${user.org_name}

---
*Tip: You can personalize this template directly in the [Email Studio](/marketing/emails) or save it in [Template Builder](/templates).*`,
      sources,
    }
  }

  // Tasks Query
  if (/\b(task|tasks|todo|action|agenda|overdue|priorit)\b/i.test(lower)) {
    sources.push({ label: 'My Tasks', href: '/sales/tasks' })

    if (!myTasks.length) {
      return {
        reply: `### ⚡ Action Items & Task Queue\n\n🎉 You have **0 open tasks** assigned to you right now. Everything is on schedule!\n\nYou can create a new task anytime by saying *"Create task Call Acme tomorrow priority urgent"*.`,
        sources,
      }
    }

    const taskItems = myTasks.map((t) => {
      const due = t.due_date ? new Date(t.due_date).toLocaleDateString() : 'No deadline'
      const badge = t.priority === 'urgent' ? '🔴 URGENT' : t.priority === 'high' ? '🟠 HIGH' : '🔵 NORMAL'
      return `• **${badge}** — **${t.title}** (Due: ${due}) · *${t.status}*`
    }).join('\n')

    return {
      reply: `### ⚡ Your High-Priority Action Items\n\nYou have **${myTasks.length}** open tasks requiring attention:\n\n${taskItems}\n\nYou can complete tasks by saying *"Mark task [name] as completed"*.`,
      sources,
    }
  }

  // Fallback
  sources.push({ label: 'Executive Workspace', href: '/' })
  sources.push({ label: 'Pipeline Board', href: '/sales/deals' })
  sources.push({ label: 'Contacts', href: '/contacts' })
  sources.push({ label: 'Tasks Board', href: '/sales/tasks' })

  return {
    reply: `### 🤖 GoFox AI Intelligence

I analyzed your workspace for **"${q}"**. Here is the live status:
• **Contacts:** **${contactsTotal.toLocaleString()}** contacts managed
• **Pipeline:** **${money(openPipelineVal, currency)}** across **${openDealsCount}** open opportunities
• **Closed Revenue:** **${money(wonVal, currency)}** won (${winRate}% win rate)
• **Pending Tasks:** **${myTasks.length}** open tasks for your attention

You can ask me to execute actions directly:
- *"Create task Follow up with Acme due tomorrow"*
- *"Create contact Alex Vance alex@vance.io"*
- *"Create deal Cloud Migration for $48,000"*
- *"Mark task [name] as completed"*`,
    sources,
  }
}
