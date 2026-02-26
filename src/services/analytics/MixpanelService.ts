import mixpanel from 'mixpanel-browser';

const MIXPANEL_TOKEN = import.meta.env.VITE_MIXPANEL_TOKEN;
const IS_DEV = import.meta.env.MODE === 'development';

let initialized = false;

export const Analytics = {
  init() {
    if (!MIXPANEL_TOKEN || initialized) return;
    mixpanel.init(MIXPANEL_TOKEN, {
      debug: IS_DEV,
      track_pageview: false,
      persistence: 'localStorage',
      ignore_dnt: false,
    });
    initialized = true;
    if (IS_DEV) console.log('Mixpanel initialized');
  },

  identify(userId: string, traits?: Record<string, any>) {
    if (!initialized) return;
    mixpanel.identify(userId);
    if (traits) {
      mixpanel.people.set({
        $user_id: userId,
        ...traits,
      });
    }
  },

  setUserProperties(properties: Record<string, any>) {
    if (!initialized) return;
    mixpanel.people.set(properties);
  },

  reset() {
    if (!initialized) return;
    mixpanel.reset();
  },

  track(event: string, properties?: Record<string, any>) {
    if (!initialized) return;
    if (IS_DEV) console.log(`[Analytics] Track: ${event}`, properties);
    mixpanel.track(event, {
      ...properties,
      timestamp: new Date().toISOString(),
    });
  },

  page(pageName: string, properties?: Record<string, any>) {
    if (!initialized) return;
    mixpanel.track('Page Viewed', {
      page: pageName,
      url: window.location.pathname,
      ...properties,
    });
  },

  timeEvent(eventName: string) {
    if (!initialized) return;
    mixpanel.time_event(eventName);
  },
};
