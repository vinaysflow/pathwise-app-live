/**
 * Supabase Edge Function: Process Deadline Notifications
 *
 * Cron job that runs daily at 2am UTC to process scheduled notifications.
 * Sends email + creates in-app notifications for upcoming deadlines.
 *
 * Environment Variables Required:
 * - SENDGRID_API_KEY: Your SendGrid API key
 * - SUPABASE_URL: Your Supabase project URL
 * - SUPABASE_SERVICE_ROLE_KEY: Service role key for admin access
 *
 * Deploy with:
 * supabase functions deploy process-deadline-notifications --no-verify-jwt
 *
 * Schedule with pg_cron (run once after deployment):
 * SELECT cron.schedule(
 *   'process-deadline-notifications',
 *   '0 2 * * *',
 *   'SELECT net.http_post(
 *     url := ''https://eqejrzlsftwocbbvmqwr.supabase.co/functions/v1/process-deadline-notifications'',
 *     headers := ''{"Content-Type": "application/json", "Authorization": "Bearer SERVICE_ROLE_KEY"}''::jsonb
 *   ) AS request_id;'
 * );
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SENDGRID_API_KEY = Deno.env.get('SENDGRID_API_KEY')
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

interface ScheduledNotification {
  id: string
  user_id: string
  notification_type: 'application_deadline' | 'scholarship_deadline'
  related_id: string
  deadline_date: string
  notify_date: string
  days_before: number
  user: {
    email: string
  }
  preferences: {
    email_enabled: boolean
    in_app_enabled: boolean
    notify_14_days: boolean
    notify_7_days: boolean
    notify_3_days: boolean
    notify_1_day: boolean
    notify_high_value: boolean
    notify_medium_value: boolean
    notify_low_value: boolean
  }
  application?: {
    school_name: string
    application_type: string
  }
  scholarship?: {
    name: string
    value: number
  }
}

serve(async (req) => {
  try {
    console.log('🚀 Starting deadline notification processing...')

    // Validate environment
    if (!SENDGRID_API_KEY || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      console.error('❌ Missing required environment variables')
      return new Response(
        JSON.stringify({ error: 'Missing required environment variables' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // Create Supabase admin client
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

    // Get today's date in YYYY-MM-DD format
    const today = new Date().toISOString().split('T')[0]
    console.log(`📅 Processing notifications for: ${today}`)

    // Fetch scheduled notifications for today
    const { data: scheduled, error: fetchError } = await supabase
      .from('notification_schedule')
      .select(`
        *,
        user:auth.users!user_id(email),
        preferences:notification_preferences!user_id(
          email_enabled,
          in_app_enabled,
          notify_14_days,
          notify_7_days,
          notify_3_days,
          notify_1_day,
          notify_high_value,
          notify_medium_value,
          notify_low_value
        )
      `)
      .eq('notify_date', today)
      .eq('sent', false)

    if (fetchError) {
      console.error('❌ Error fetching scheduled notifications:', fetchError)
      return new Response(
        JSON.stringify({ error: 'Failed to fetch notifications', details: fetchError }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      )
    }

    console.log(`📬 Found ${scheduled?.length || 0} scheduled notifications`)

    if (!scheduled || scheduled.length === 0) {
      return new Response(
        JSON.stringify({ success: true, processed: 0, message: 'No notifications to process' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    }

    let processedCount = 0
    let skippedCount = 0
    let errorCount = 0

    // Process each scheduled notification
    for (const item of scheduled) {
      try {
        // Check if user has preferences
        const prefs = item.preferences

        if (!prefs) {
          console.log(`⏭️  Skipping user ${item.user_id}: No preferences found`)
          skippedCount++
          continue
        }

        // Check if user wants this notification tier
        const shouldSend = checkPreferences(item, prefs)

        if (!shouldSend) {
          console.log(`⏭️  Skipping notification ${item.id}: User preferences disabled`)
          skippedCount++

          // Mark as sent even though we skipped (to avoid re-processing)
          await supabase
            .from('notification_schedule')
            .update({ sent: true, sent_at: new Date().toISOString() })
            .eq('id', item.id)

          continue
        }

        // Fetch related data (application or scholarship)
        const relatedData = await fetchRelatedData(supabase, item)

        if (!relatedData) {
          console.log(`⚠️  Skipping notification ${item.id}: Related data not found`)
          skippedCount++
          continue
        }

        // Send email if enabled
        if (prefs.email_enabled) {
          await sendDeadlineEmail(item, relatedData)
        }

        // Create in-app notification if enabled
        if (prefs.in_app_enabled) {
          await createInAppNotification(supabase, item, relatedData)
        }

        // Mark as sent
        await supabase
          .from('notification_schedule')
          .update({ sent: true, sent_at: new Date().toISOString() })
          .eq('id', item.id)

        processedCount++
        console.log(`✅ Processed notification ${item.id}`)

      } catch (error) {
        console.error(`❌ Error processing notification ${item.id}:`, error)
        errorCount++
        // Continue with next notification
      }
    }

    console.log('═══════════════════════════════════════════════════════')
    console.log('PROCESSING SUMMARY')
    console.log('═══════════════════════════════════════════════════════')
    console.log(`✅ Processed: ${processedCount}`)
    console.log(`⏭️  Skipped: ${skippedCount}`)
    console.log(`❌ Errors: ${errorCount}`)

    return new Response(
      JSON.stringify({
        success: true,
        processed: processedCount,
        skipped: skippedCount,
        errors: errorCount
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('❌ Fatal error in process-deadline-notifications:', error)
    return new Response(
      JSON.stringify({
        error: error.message,
        stack: error.stack
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
})

/**
 * Check if user preferences allow this notification to be sent
 */
function checkPreferences(item: ScheduledNotification, prefs: any): boolean {
  // Check if notification tier is enabled
  const daysPref = `notify_${item.days_before}_days`
  if (prefs[daysPref] === false) {
    return false
  }

  // For scholarships, check value tier
  if (item.notification_type === 'scholarship_deadline' && item.scholarship) {
    const value = item.scholarship.value || 0
    const tier = value >= 5000 ? 'high' : value >= 1000 ? 'medium' : 'low'
    const valuePref = `notify_${tier}_value`

    if (prefs[valuePref] === false) {
      return false
    }
  }

  return true
}

/**
 * Fetch related data (application or scholarship details)
 */
async function fetchRelatedData(supabase: any, item: ScheduledNotification): Promise<any> {
  if (item.notification_type === 'application_deadline') {
    const { data, error } = await supabase
      .from('user_applications')
      .select(`
        *,
        school:schools(name)
      `)
      .eq('id', item.related_id)
      .single()

    if (error) {
      console.error('Error fetching application:', error)
      return null
    }

    return {
      type: 'application',
      school_name: data.school?.name || data.school_name || 'Unknown School',
      application_type: data.application_type || 'Regular Decision',
      deadline: data.deadline
    }
  } else {
    const { data, error } = await supabase
      .from('scholarships')
      .select('*')
      .eq('id', item.related_id)
      .single()

    if (error) {
      console.error('Error fetching scholarship:', error)
      return null
    }

    return {
      type: 'scholarship',
      name: data.name,
      value: data.value,
      deadline: data.deadline
    }
  }
}

/**
 * Send deadline email via SendGrid
 */
async function sendDeadlineEmail(item: ScheduledNotification, relatedData: any): Promise<void> {
  const daysUntil = item.days_before
  const deadlineDate = new Date(item.deadline_date).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })

  let subject = ''
  let title = ''
  let description = ''

  if (relatedData.type === 'application') {
    title = `${relatedData.school_name} Application`
    description = `${relatedData.application_type} deadline`

    if (daysUntil === 0) {
      subject = `⏰ Application Deadline TODAY: ${relatedData.school_name}`
    } else if (daysUntil === 1) {
      subject = `⚠️ Application Deadline TOMORROW: ${relatedData.school_name}`
    } else if (daysUntil <= 3) {
      subject = `🔔 ${daysUntil} days until ${relatedData.school_name} deadline`
    } else {
      subject = `📅 ${relatedData.school_name} deadline in ${daysUntil} days`
    }
  } else {
    title = relatedData.name
    description = `Scholarship worth $${relatedData.value.toLocaleString()}`

    if (daysUntil === 0) {
      subject = `⏰ Scholarship Deadline TODAY: ${relatedData.name}`
    } else if (daysUntil === 1) {
      subject = `⚠️ Scholarship Deadline TOMORROW: ${relatedData.name}`
    } else {
      subject = `💰 Scholarship deadline in ${daysUntil} days: ${relatedData.name}`
    }
  }

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center; }
        .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px; }
        .deadline-box { background: white; padding: 25px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #ef4444; }
        .days-remaining { font-size: 48px; font-weight: bold; color: #ef4444; text-align: center; margin: 20px 0; }
        .cta-button { display: inline-block; background: #667eea; color: white; padding: 15px 30px; border-radius: 8px; text-decoration: none; font-weight: bold; margin: 20px 0; }
        .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1 style="margin: 0; font-size: 32px;">${daysUntil === 0 ? '⏰' : daysUntil === 1 ? '⚠️' : '📅'} Deadline Reminder</h1>
        </div>
        <div class="content">
          <div class="deadline-box">
            <h2 style="margin: 0 0 10px 0; color: #1f2937;">${title}</h2>
            <p style="margin: 0; color: #6b7280;">${description}</p>

            <div class="days-remaining">
              ${daysUntil === 0 ? 'DUE TODAY!' : daysUntil === 1 ? 'DUE TOMORROW!' : `${daysUntil} days`}
            </div>

            <p style="margin: 20px 0; font-size: 18px; color: #1f2937;">
              <strong>Deadline:</strong> ${deadlineDate}
            </p>

            <a href="https://pathwiz.com/applications" class="cta-button">
              View in PathWiz →
            </a>
          </div>

          <p style="color: #6b7280; font-size: 14px; margin: 20px 0;">
            💡 <strong>Tip:</strong> Make sure all your materials are ready and submitted well before the deadline to avoid last-minute issues.
          </p>
        </div>
        <div class="footer">
          <p>You're receiving this because you have deadline notifications enabled.</p>
          <p><a href="https://pathwiz.com/settings/notifications" style="color: #667eea;">Update notification preferences</a></p>
          <p style="margin: 5px 0;">PathWiz • Your College Planning Assistant</p>
        </div>
      </div>
    </body>
    </html>
  `

  // Send via SendGrid
  const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${SENDGRID_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      personalizations: [{
        to: [{ email: item.user.email }],
        subject: subject
      }],
      from: {
        email: 'deadlines@pathwiz.com',
        name: 'PathWiz Deadlines'
      },
      content: [{
        type: 'text/html',
        value: htmlContent
      }]
    })
  })

  if (!response.ok) {
    const errorText = await response.text()
    console.error('❌ SendGrid error:', errorText)
    throw new Error(`Failed to send email: ${errorText}`)
  }

  console.log(`📧 Email sent to ${item.user.email}`)
}

/**
 * Create in-app notification
 */
async function createInAppNotification(supabase: any, item: ScheduledNotification, relatedData: any): Promise<void> {
  const daysUntil = item.days_before
  let title = ''
  let message = ''
  let priority = 'normal'

  if (relatedData.type === 'application') {
    title = `Application deadline ${daysUntil === 0 ? 'today' : daysUntil === 1 ? 'tomorrow' : `in ${daysUntil} days`}`
    message = `${relatedData.school_name} ${relatedData.application_type} is due ${daysUntil === 0 ? 'today' : daysUntil === 1 ? 'tomorrow' : `in ${daysUntil} days`}`
  } else {
    title = `Scholarship deadline ${daysUntil === 0 ? 'today' : daysUntil === 1 ? 'tomorrow' : `in ${daysUntil} days`}`
    message = `${relatedData.name} ($${relatedData.value.toLocaleString()}) is due ${daysUntil === 0 ? 'today' : daysUntil === 1 ? 'tomorrow' : `in ${daysUntil} days`}`
  }

  if (daysUntil === 0) priority = 'urgent'
  else if (daysUntil === 1) priority = 'high'
  else if (daysUntil <= 3) priority = 'high'

  const { error } = await supabase
    .from('notifications')
    .insert({
      user_id: item.user_id,
      type: 'deadline',
      title: title,
      message: message,
      priority: priority,
      sent_via: ['in_app'],
      metadata: {
        applicationId: relatedData.type === 'application' ? item.related_id : null,
        scholarshipId: relatedData.type === 'scholarship' ? item.related_id : null,
        deadlineDate: item.deadline_date,
        daysUntil: daysUntil,
        schoolName: relatedData.type === 'application' ? relatedData.school_name : relatedData.name
      }
    })

  if (error) {
    console.error('❌ Error creating in-app notification:', error)
    throw error
  }

  console.log(`🔔 In-app notification created for user ${item.user_id}`)
}
