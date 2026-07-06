import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.visionnoble.app',
  appName: 'Vision Noble',
  webDir: 'www',
  server: {
    androidScheme: 'https'
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      launchAutoHide: true,
      backgroundColor: "#2D8A56",
      androidSplashResourceName: "ic_launcher",
      androidScaleType: "CENTER_INSIDE",
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
      layoutName: "launch_screen"
    },
    CapacitorSQLite: {
      iosIsSecure: true,
      androidIsSecure: true,
      inAppBrowserResizeHeight: true
    },
    Filesystem: {
      preferSharedBucket: false
    }
  }
};

export default config;
