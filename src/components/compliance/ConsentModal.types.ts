/**
 * TypeScript types for ConsentModal component
 * Data collection consent for alpha testing
 */

export interface ConsentModalProps {
  /**
   * Callback fired when user successfully gives consent
   * Parent should set consentGiven state to true
   */
  onConsentGiven: () => void;

  /**
   * Optional callback fired when user exits without consent
   * Parent can handle navigation/reset logic
   */
  onExit?: () => void;
}

/**
 * Constants for consent modal
 */
export const CONSENT_CONSTANTS = {
  /** SessionStorage key for consent status */
  STORAGE_KEY: 'consent_given',

  /** Value stored when consent is given */
  VERIFIED_VALUE: 'true',
} as const;

/**
 * Data collection items disclosed to user
 */
export const DATA_COLLECTION_ITEMS = [
  {
    category: 'Name',
    purpose: 'For personalization',
  },
  {
    category: 'Academic data',
    purpose: 'GPA, test scores for matching',
  },
  {
    category: 'Preferences',
    purpose: 'Interests, budget for recommendations',
  },
] as const;
