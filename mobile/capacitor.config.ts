import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.ficklefoibles.morris',
  appName: 'Morris',
  webDir: 'dist',
  ios: {
    // The page never scrolls; without this the whole table rubber-bands.
    scrollEnabled: false,
  },
  // Dwindle has no status bar either.
  plugins: { SystemBars: { hidden: true } },
};

export default config;
