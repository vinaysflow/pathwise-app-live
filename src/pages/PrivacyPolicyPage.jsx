import React from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * Privacy Policy Page
 *
 * Full privacy policy accessible at /privacy
 * Required for legal compliance (FERPA, COPPA, GDPR)
 */

const PrivacyPolicyPage = () => {
  const navigate = useNavigate();

  return (
    <div className="gradient-bg min-h-screen-dvh py-12 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12 fade-in">
          <button
            onClick={() => navigate(-1)}
            className="mb-6 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-all inline-flex items-center gap-2"
          >
            ← Back
          </button>
          <h1 className="text-5xl font-bold text-white mb-4">Privacy Policy</h1>
          <p className="text-white/70 text-lg">
            Last Updated: February 8, 2026
          </p>
        </div>

        {/* Content */}
        <div className="glass rounded-2xl p-8 md:p-12 space-y-8 fade-in">
          {/* Introduction */}
          <section>
            <p className="text-white/80 leading-relaxed">
              MyPathWiz ("we," "our," or "us") is committed to protecting your privacy.
              This Privacy Policy explains how we collect, use, disclose, and safeguard your
              information when you use our college application planning service.
            </p>
          </section>

          {/* Data Collection */}
          <section>
            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
              <span>📊</span>
              Data We Collect
            </h2>
            <div className="space-y-4 text-white/80">
              <div>
                <h3 className="font-semibold text-white mb-2">1. Information You Provide</h3>
                <ul className="list-disc list-inside ml-4 space-y-2">
                  <li><strong className="text-white">Personal Information:</strong> Name, email address, grade level</li>
                  <li><strong className="text-white">Academic Data:</strong> GPA, test scores (SAT/ACT), coursework, class rank</li>
                  <li><strong className="text-white">Preferences:</strong> Intended major, college preferences, location preferences, budget</li>
                  <li><strong className="text-white">Extracurricular Activities:</strong> Clubs, sports, volunteer work, leadership positions</li>
                  <li><strong className="text-white">Application Materials:</strong> Essays, recommendation requests, application status</li>
                  <li><strong className="text-white">Push Notification Tokens:</strong> If you enable push notifications on our mobile app, we collect a device token to deliver notifications about application deadlines, scholarship matches, and important updates. You can disable push notifications at any time in your device settings.</li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-white mb-2">2. Automatically Collected Information</h3>
                <ul className="list-disc list-inside ml-4 space-y-2">
                  <li>Browser type and version</li>
                  <li>Device information</li>
                  <li>IP address (anonymized)</li>
                  <li>Usage data (pages visited, time spent)</li>
                </ul>
              </div>
            </div>
          </section>

          {/* How We Use Data */}
          <section>
            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
              <span>🎯</span>
              How We Use Your Data
            </h2>
            <ul className="space-y-3 text-white/80">
              <li className="flex items-start gap-3">
                <span className="text-blue-400 mt-1">•</span>
                <span><strong className="text-white">College Matching:</strong> To match you with colleges that fit your academic profile, preferences, and goals</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-blue-400 mt-1">•</span>
                <span><strong className="text-white">Scholarship Discovery:</strong> To identify scholarships you're eligible for based on your profile</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-blue-400 mt-1">•</span>
                <span><strong className="text-white">Application Management:</strong> To help you track and organize your college applications</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-blue-400 mt-1">•</span>
                <span><strong className="text-white">Service Improvement:</strong> To improve our algorithms and user experience</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-blue-400 mt-1">•</span>
                <span><strong className="text-white">Communication:</strong> To send you important updates about your applications and deadlines</span>
              </li>
            </ul>
          </section>

          {/* Data Storage */}
          <section>
            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
              <span>💾</span>
              Data Storage & Security
            </h2>
            <div className="space-y-4 text-white/80">
              <p>
                <strong className="text-white">Local Storage:</strong> On the web, some data is stored in your browser
                for performance. On our mobile apps, data is stored securely in your device's native storage.
                This data is cleared when you log out or delete your account.
              </p>
              <p>
                <strong className="text-white">Cloud Storage:</strong> Your account data is securely stored in
                encrypted databases hosted by Supabase, a trusted cloud provider that complies with industry
                security standards (SOC 2, GDPR).
              </p>
              <p>
                <strong className="text-white">Security Measures:</strong>
              </p>
              <ul className="list-disc list-inside ml-4 space-y-2">
                <li>End-to-end encryption for data transmission (HTTPS/TLS)</li>
                <li>Encrypted storage at rest</li>
                <li>Regular security audits</li>
                <li>Access controls and authentication</li>
                <li>Automatic logout after inactivity</li>
              </ul>
            </div>
          </section>

          {/* Data Sharing */}
          <section>
            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
              <span>🔒</span>
              Data Sharing
            </h2>
            <div className="space-y-4 text-white/80">
              <p className="font-semibold text-white text-lg">
                We do NOT sell or share your personal data with third parties.
              </p>
              <p>
                We may share anonymized, aggregated data for research purposes, but this data
                cannot be used to identify you personally.
              </p>
              <p>
                <strong className="text-white">Exceptions:</strong> We may disclose your information only if:
              </p>
              <ul className="list-disc list-inside ml-4 space-y-2">
                <li>Required by law (court order, subpoena)</li>
                <li>To protect our rights or safety</li>
                <li>With your explicit consent</li>
              </ul>
            </div>
          </section>

          {/* Your Rights */}
          <section>
            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
              <span>🛡️</span>
              Your Rights
            </h2>
            <div className="space-y-4 text-white/80">
              <p>You have the right to:</p>
              <ul className="space-y-3">
                <li className="flex items-start gap-3">
                  <span className="text-green-400 mt-1">✓</span>
                  <span><strong className="text-white">Access:</strong> Request a copy of all your data</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-green-400 mt-1">✓</span>
                  <span><strong className="text-white">Correct:</strong> Update inaccurate information</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-green-400 mt-1">✓</span>
                  <span><strong className="text-white">Delete:</strong> Request deletion of all your data (Settings → Delete Account) — removes all data from our servers, including your profile, applications, essays, and authentication credentials.</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-green-400 mt-1">✓</span>
                  <span><strong className="text-white">Export:</strong> Download your data in a portable format</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-green-400 mt-1">✓</span>
                  <span><strong className="text-white">Withdraw Consent:</strong> Stop using the service at any time</span>
                </li>
              </ul>
            </div>
          </section>

          {/* FERPA Compliance */}
          <section>
            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
              <span>📚</span>
              FERPA Compliance
            </h2>
            <div className="space-y-4 text-white/80">
              <p>
                The Family Educational Rights and Privacy Act (FERPA) protects the privacy of student
                education records. We comply with FERPA by:
              </p>
              <ul className="list-disc list-inside ml-4 space-y-2">
                <li>Requiring age verification (13+ years old)</li>
                <li>Obtaining explicit consent before collecting educational data</li>
                <li>Not sharing educational records without consent</li>
                <li>Providing access to view and delete your records</li>
                <li>Maintaining security of educational information</li>
              </ul>
            </div>
          </section>

          {/* COPPA Compliance */}
          <section>
            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
              <span>👶</span>
              COPPA Compliance
            </h2>
            <div className="space-y-4 text-white/80">
              <p>
                The Children's Online Privacy Protection Act (COPPA) requires parental consent for
                users under 13. We comply by:
              </p>
              <ul className="list-disc list-inside ml-4 space-y-2">
                <li>Blocking access for users under 13</li>
                <li>Age verification on first visit</li>
                <li>Not knowingly collecting data from children under 13</li>
              </ul>
            </div>
          </section>

          {/* Cookies */}
          <section>
            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
              <span>🍪</span>
              Cookies & Tracking
            </h2>
            <div className="space-y-4 text-white/80">
              <p>We use cookies and similar technologies for:</p>
              <ul className="list-disc list-inside ml-4 space-y-2">
                <li>Authentication (keeping you logged in)</li>
                <li>Preferences (remembering your settings)</li>
                <li>Analytics (understanding how you use the site)</li>
              </ul>
              <p>
                You can control cookies through your browser settings, but some features may not work
                if you disable them.
              </p>
              <p>
                On iOS, we request your permission via App Tracking Transparency before any analytics
                tracking occurs. If you decline, no analytics data is collected. On Android, analytics
                data is collected for service improvement; you can opt out in your device settings.
              </p>
            </div>
          </section>

          {/* Mobile App Specific */}
          <section>
            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
              <span>📱</span>
              Mobile App Users
            </h2>
            <p className="text-white/80">
              Our mobile apps (iOS and Android) access the same backend services as our website.
              Additional data practices specific to mobile include: device push notification tokens
              (if permitted), App Tracking Transparency consent status (iOS), and native device
              storage for session persistence. No additional personal data is collected beyond what
              is described above.
            </p>
          </section>

          {/* Changes to Policy */}
          <section>
            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
              <span>📝</span>
              Changes to This Policy
            </h2>
            <p className="text-white/80">
              We may update this Privacy Policy from time to time. We will notify you of any changes
              by posting the new policy on this page and updating the "Last Updated" date.
            </p>
          </section>

          {/* Contact */}
          <section>
            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
              <span>📧</span>
              Contact Us
            </h2>
            <div className="text-white/80 space-y-2">
              <p>
                If you have questions about this Privacy Policy or want to exercise your rights,
                please contact us:
              </p>
              <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                <p><strong className="text-white">Email:</strong> privacy@mypathwiz.com</p>
                <p><strong className="text-white">Support:</strong> support@mypathwiz.com</p>
              </div>
            </div>
          </section>

          {/* Acknowledgment */}
          <section className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-6">
            <h3 className="font-semibold text-blue-200 mb-3">Acknowledgment</h3>
            <p className="text-blue-200/80 text-sm">
              By using MyPathWiz, you acknowledge that you have read and understood this Privacy Policy
              and agree to its terms. If you do not agree, please do not use our service.
            </p>
          </section>
        </div>

        {/* Footer Actions */}
        <div className="mt-8 text-center">
          <button
            onClick={() => navigate(-1)}
            className="px-8 py-3 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-xl hover:from-blue-600 hover:to-purple-600 transition-all duration-200 font-semibold shadow-lg active:scale-95"
          >
            I Understand
          </button>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicyPage;
