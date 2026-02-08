import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.mypathwiz.app',
  appName: 'MyPathWiz',
  webDir: 'dist',
  server: { androidScheme: 'https' },
  plugins: {
    SplashScreen: { launchShowDuration: 2000, backgroundColor: '#3b82f6' },
    StatusBar: { style: 'LIGHT', backgroundColor: '#3b82f6' },
  },
};

export default config;
