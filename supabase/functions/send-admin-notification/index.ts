/**
 * Supabase Edge Function: Send Admin Notification
 *
 * Sends email to admin when new user signs up via email gate.
 * Uses SendGrid API for email delivery.
 *
 * Environment Variables Required:
 * - SENDGRID_API_KEY: Your SendGrid API key
 * - ADMIN_EMAIL: Email to receive notifications (default: vinay@aurviaglobal.com)
 *
 * Deploy with:
 * supabase functions deploy send-admin-notification --no-verify-jwt
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

const SENDGRID_API_KEY = Deno.env.get('SENDGRID_API_KEY')
const ADMIN_EMAIL = Deno.env.get('ADMIN_EMAIL') || 'vinay@aurviaglobal.com'

interface NotificationPayload {
  email: string
  created_at: string
  context?: string // e.g., 'add_to_applications', 'view_school_details', 'view_scholarships'
  metadata?: {
    school_name?: string
    feature?: string
  }
}

serve(async (req) => {
  try {
    // Parse request body
    const payload: NotificationPayload = await req.json()
    console.log('📧 Sending admin notification:', payload)

    // Validate payload
    if (!payload.email || !payload.created_at) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: email, created_at' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // Check SendGrid API key
    if (!SENDGRID_API_KEY) {
      console.error('❌ SENDGRID_API_KEY not configured')
      return new Response(
        JSON.stringify({ error: 'SendGrid not configured' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // Build email content based on context
    const context = payload.context || 'email_gate_signup'
    const schoolName = payload.metadata?.school_name || 'N/A'
    const feature = payload.metadata?.feature || 'Add to Applications'

    const subject = `🎓 New PathWiz Signup - ${context}`
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center; }
          .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px; }
          .info-box { background: white; padding: 20px; border-radius: 8px; margin: 15px 0; border-left: 4px solid #667eea; }
          .label { font-weight: bold; color: #667eea; margin-bottom: 5px; }
          .value { color: #333; font-size: 16px; }
          .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
          .badge { display: inline-block; background: #10b981; color: white; padding: 5px 12px; border-radius: 20px; font-size: 12px; font-weight: bold; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 style="margin: 0; font-size: 28px;">🎉 New User Signup!</h1>
            <p style="margin: 10px 0 0; opacity: 0.9;">PathWiz Email Gate Conversion</p>
          </div>
          <div class="content">
            <div class="info-box">
              <div class="label">📧 Email Address</div>
              <div class="value">${payload.email}</div>
            </div>

            <div class="info-box">
              <div class="label">⏰ Signup Time</div>
              <div class="value">${new Date(payload.created_at).toLocaleString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                timeZoneName: 'short'
              })}</div>
            </div>

            <div class="info-box">
              <div class="label">🎯 Conversion Context</div>
              <div class="value">
                <span class="badge">${feature}</span>
                ${schoolName !== 'N/A' ? `<br><small style="color: #666;">School: ${schoolName}</small>` : ''}
              </div>
            </div>

            <div class="info-box">
              <div class="label">📊 Quick Actions</div>
              <div class="value">
                <a href="https://eqejrzlsftwocbbvmqwr.supabase.co/project/default/auth/users" style="color: #667eea; text-decoration: none;">→ View in Supabase Dashboard</a><br>
                <a href="https://analytics.google.com" style="color: #667eea; text-decoration: none;">→ Check Google Analytics</a>
              </div>
            </div>
          </div>
          <div class="footer">
            <p>This notification was sent by PathWiz Email Gate System</p>
            <p style="margin: 5px 0;">MyPathWiz • Powered by Supabase & SendGrid</p>
          </div>
        </div>
      </body>
      </html>
    `

    const textContent = `
New PathWiz Signup - Email Gate Conversion

📧 Email: ${payload.email}
⏰ Time: ${new Date(payload.created_at).toLocaleString()}
🎯 Context: ${feature}
${schoolName !== 'N/A' ? `🏫 School: ${schoolName}` : ''}

---
View in Supabase: https://eqejrzlsftwocbbvmqwr.supabase.co/project/default/auth/users
Check Analytics: https://analytics.google.com

This notification was sent by PathWiz Email Gate System.
    `

    // Send email via SendGrid
    const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SENDGRID_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        personalizations: [{
          to: [{ email: ADMIN_EMAIL }],
          subject: subject
        }],
        from: {
          email: 'notifications@mypathwiz.com',
          name: 'PathWiz Notifications'
        },
        reply_to: {
          email: payload.email
        },
        content: [
          {
            type: 'text/plain',
            value: textContent
          },
          {
            type: 'text/html',
            value: htmlContent
          }
        ]
      })
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('❌ SendGrid error:', errorText)
      return new Response(
        JSON.stringify({ error: 'Failed to send email', details: errorText }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      )
    }

    console.log('✅ Email sent successfully to:', ADMIN_EMAIL)

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Admin notification sent',
        recipient: ADMIN_EMAIL
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('❌ Error in send-admin-notification:', error)
    return new Response(
      JSON.stringify({
        error: error.message,
        stack: error.stack
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
})
