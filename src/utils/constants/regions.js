/**
 * Geographic Regions and State Mappings
 *
 * Defines the relationship between US states and geographic regions.
 * Used for location preference filtering in Step 3 of profile setup.
 *
 * Extracted from alpha version (index.html.backup)
 */

/**
 * US Geographic regions
 */
export const REGIONS = [
  { code: 'Northeast', name: 'Northeast', emoji: '🗽' },
  { code: 'Southeast', name: 'Southeast', emoji: '🌴' },
  { code: 'Midwest', name: 'Midwest', emoji: '🌾' },
  { code: 'Southwest', name: 'Southwest', emoji: '🌵' },
  { code: 'West', name: 'West', emoji: '🏔️' }
];

/**
 * States mapped to their geographic regions
 *
 * Used to determine if a school's location matches user preferences.
 * Based on US Census Bureau regional classifications.
 */
export const STATES_BY_REGION = {
  Northeast: [
    'CT', 'ME', 'MA', 'NH', 'NJ', 'NY', 'PA', 'RI', 'VT'
  ],

  Southeast: [
    'AL', 'AR', 'DE', 'FL', 'GA', 'KY', 'LA', 'MD', 'MS',
    'NC', 'SC', 'TN', 'VA', 'WV'
  ],

  Midwest: [
    'IL', 'IN', 'IA', 'KS', 'MI', 'MN', 'MO', 'NE', 'ND',
    'OH', 'SD', 'WI'
  ],

  Southwest: [
    'AZ', 'NM', 'OK', 'TX'
  ],

  West: [
    'AK', 'CA', 'CO', 'HI', 'ID', 'MT', 'NV', 'OR', 'UT',
    'WA', 'WY'
  ]
};

/**
 * Get region for a specific state code
 *
 * @param {string} stateCode - 2-letter state code
 * @returns {string} Region name or empty string if not found
 */
export const getRegionForState = (stateCode) => {
  for (const [region, states] of Object.entries(STATES_BY_REGION)) {
    if (states.includes(stateCode)) {
      return region;
    }
  }
  return '';
};

/**
 * Get all states in a specific region
 *
 * @param {string} region - Region name
 * @returns {string[]} Array of 2-letter state codes
 */
export const getStatesInRegion = (region) => {
  return STATES_BY_REGION[region] || [];
};

/**
 * Check if a state is in any of the preferred regions
 *
 * @param {string} stateCode - 2-letter state code
 * @param {string[]} preferredRegions - Array of preferred region names
 * @returns {boolean} True if state is in any preferred region
 */
export const isStateInPreferredRegions = (stateCode, preferredRegions) => {
  if (!preferredRegions || preferredRegions.length === 0) {
    return true; // No preference means all regions are acceptable
  }

  const stateRegion = getRegionForState(stateCode);
  return preferredRegions.includes(stateRegion);
};
