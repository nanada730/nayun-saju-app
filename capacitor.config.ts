import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.nanada730.nayunsaju',
  appName: '달빛사주',
  webDir: 'dist',
  // 사주 계산은 전부 기기 안에서 이뤄집니다. 서버 URL을 두지 않아 원격 페이지를 불러오지 않습니다.
  server: {
    androidScheme: 'https',
  },
  ios: {
    contentInset: 'never',
    backgroundColor: '#FBF8F1',
  },
  android: {
    backgroundColor: '#FBF8F1',
    allowMixedContent: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: true,
      backgroundColor: '#FBF8F1',
      showSpinner: false,
      androidScaleType: 'CENTER_CROP',
      splashFullScreen: false,
      splashImmersive: false,
    },
  },
};

export default config;
