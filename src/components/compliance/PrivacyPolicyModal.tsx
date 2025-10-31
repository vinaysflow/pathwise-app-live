/**
 * PrivacyPolicyModal Component
 *
 * Displays privacy policy information in a modal overlay.
 * Shows what data is collected, how it's stored, and user rights.
 *
 * Features:
 * - Clear privacy policy disclosure
 * - Close button to dismiss
 * - Scrollable content for long text
 * - Structured sections for readability
 *
 * @component
 * @example
 * ```tsx
 * <PrivacyPolicyModal onClose={() => setShowPrivacy(false)} />
 * ```
 */

import type { PrivacyPolicyModalProps } from './PrivacyPolicyModal.types';
import { PRIVACY_SECTIONS } from './PrivacyPolicyModal.types';

export default function PrivacyPolicyModal({ onClose }: PrivacyPolicyModalProps) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto">
        {/* Header with Close Button */}
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">Privacy Policy</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 text-2xl leading-none"
            aria-label="Close privacy policy"
          >
            ✕
          </button>
        </div>

        {/* Privacy Policy Content */}
        <div className="text-sm space-y-4">
          {PRIVACY_SECTIONS.map((section) => (
            <div key={section.title}>
              <h3 className="font-semibold mb-2">{section.title}</h3>
              <p>{section.content}</p>

              {/* Render list items if present */}
              {section.items && (
                <ul className="list-disc list-inside ml-4 mt-2">
                  {section.items.map((item, index) => (
                    <li key={index}>
                      {item.includes('(Optional)') ? (
                        <>
                          <strong>
                            {item.split(':')[0]}:
                          </strong>
                          {item.split(':').slice(1).join(':')}
                        </>
                      ) : (
                        item
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
