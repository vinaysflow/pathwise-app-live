import React from 'react';

/**
 * MarketingFooter Component
 *
 * Ultra-minimal footer for Gen Z/Alpha
 * Just essentials - no bloat
 */
export default function MarketingFooter() {
  return (
    <footer className="bg-white border-t border-gray-100 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 text-sm text-gray-500">
          {/* Copyright */}
          <div>
            © 2025 MyPathWiz. All rights reserved.
          </div>

          {/* Links */}
          <div className="flex gap-6">
            <a
              href="/privacy"
              className="hover:text-purple-600 transition-colors"
            >
              Privacy
            </a>
            <a
              href="/terms"
              className="hover:text-purple-600 transition-colors"
            >
              Terms
            </a>
            <a
              href="mailto:support@aurviaglobal.com"
              className="hover:text-purple-600 transition-colors"
            >
              Contact
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
