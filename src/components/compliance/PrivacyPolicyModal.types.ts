/**
 * TypeScript types for PrivacyPolicyModal component
 * Privacy policy display modal
 */

export interface PrivacyPolicyModalProps {
  /**
   * Callback fired when user closes the modal
   */
  onClose: () => void;
}

/**
 * Privacy policy sections displayed in the modal
 */
export const PRIVACY_SECTIONS = [
  {
    title: 'Data Collection',
    content: 'We collect minimal data for college matching:',
    items: [
      'Name (for personalization)',
      'Academic data (GPA, test scores for matching)',
      'Preferences (interests, budget for recommendations)',
      'Feedback Information (Optional): Name, email (if provided), and feedback content used solely to respond and improve our service',
    ],
  },
  {
    title: 'Data Storage',
    content: 'All data is stored locally in your browser and cleared when you close it. We do not store data on our servers.',
  },
  {
    title: 'Data Sharing',
    content: 'We do not share your data with any third parties.',
  },
  {
    title: 'Your Rights',
    content: 'You can delete all your data by clicking "Clear All Data" below or closing your browser.',
  },
  {
    title: 'Contact',
    content: 'For privacy questions: support@aurviaglobal.com',
  },
] as const;
