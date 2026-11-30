# 달빛사주 (Dalbit Saju)

달빛 한지 톤(아이보리·먹빛·금색)의 사주 앱. 만세력 4기둥·오행·오늘의 운세를 **근거와 함께** 보여 주고,
입력한 생년월일시는 기기(localStorage)에만 저장합니다. 서버·로그인·광고·분석 도구 없음.

- 웹/PWA 라이브: https://nayun-saju.nanada730.workers.dev
- 개인정보처리방침: https://nayun-saju.nanada730.workers.dev/privacy.html
- 이용약관: https://nayun-saju.nanada730.workers.dev/terms.html
- 스토어 제출 키트: `../documents/saju-store-launch-kit-2026-11-30.md`

## v2.0 업그레이드

- **오늘**: 100점 카드(어제 대비 변화량·한 줄 결론·근거 3단 배지) + 6구간 시간대 흐름 그래프 + 30일 운세 캘린더(날짜 탭)
- **오행**: 오행 비율 도넛 + 오각 레이더 차트, 오행별 많음/적음·비유·보완 한 마디
- **풀이**: 상단 한 줄 결론 + `왜? (근거 보기)`, 다음 대운 D-day 카드, 0세~미래 대운 타임라인, 올해 세운 카드
- **궁합**: 저장 프로필 2명(또는 직접 입력) 비교 — 100점 점수, 추천/보류/비추천 3버튼, 케미·갈등 포인트, 한 줄 판정(참고용)
- **신뢰**: `광고 없음` · `시각 몰라도 OK` · `계산 기준 v2.2` 고정 배지, 입력 첫 화면 삼주 안내 배지

## 구성

```
src/lib/data.ts        천간·지지·오행·지장간·12운성·합충형파해·신살 규칙표
src/lib/readings.ts    해석 문구(일간 10종·십성·오행·일지·신살)
src/lib/engine.ts      manseryeok 래퍼 + 오행 분석 + 오늘의 운세 + 풀이 조립
src/lib/forecast.ts    v2.0 — 시간대 흐름·30일 캘린더·대운 D-day·올해 세운·궁합 점수
src/lib/profiles.ts    localStorage 프로필 저장/전환
src/components/*       명식 · 풀이 · 오행 · 오늘 · 프로필 · 입력 폼
public/privacy.html    개인정보처리방침 (스토어 제출용 · 앱 안에서도 링크)
public/terms.html      이용약관
public/                manifest, SVG/PNG 아이콘, 서비스 워커
scripts/verify.mjs     헤드리스 브라우저 검증(로컬·라이브 공용)
scripts/make-icons.mjs          SVG 아이콘 → PWA PNG 생성
scripts/make-native-assets.mjs  iOS/Android 앱 아이콘·스플래시 생성
scripts/make-store-shots.mjs    스토어 스크린샷·기능 그래픽 생성
capacitor.config.ts    네이티브 앱 설정 (appId com.nanada730.nayunsaju)
ios/                   Capacitor iOS 프로젝트 (Xcode)
android/               Capacitor Android 프로젝트 (Gradle)
.github/workflows/build-native.yml  클라우드 빌드 (Android .aab / iOS .ipa)
```

## 명령

```bash
npm install
npm test          # 계산 단위 테스트 28개 (manseryeok 검증값 대조 + v2.0 계산)
npm run build     # tsc --noEmit && vite build
node scripts/verify.mjs                                   # 로컬 dist 검증
node scripts/verify-v2.mjs                                # v2.0 기능 5종 클릭 검증(로컬)
BASE_URL=https://nayun-saju.nanada730.workers.dev node scripts/verify-v2.mjs   # 라이브 v2.0 검증
```

배포(Cloudflare Workers, 워커 이름 `nayun-saju`):

```bash
npm run build
CLOUDFLARE_API_TOKEN="$CLOUDFLARE_API_TOKEN" \
CLOUDFLARE_ACCOUNT_ID="$CLOUDFLARE_ACCOUNT_ID" \
npx wrangler deploy
```

## 네이티브 앱 (iOS / Android)

```bash
npm run build
npx cap sync            # dist → ios/App/App/public, android/app/src/main/assets/public
npx cap open ios        # Xcode (macOS에서만)
npx cap open android    # Android Studio
```

로컬 안드로이드 빌드 (JDK 21 + Android SDK 36 필요):

```bash
cd android
./gradlew assembleDebug     # app/build/outputs/apk/debug/app-debug.apk
./gradlew bundleRelease     # app/build/outputs/bundle/release/app-release.aab
```

`local.properties`에 `sdk.dir=...`를 두거나 `ANDROID_HOME`을 설정하세요.
맥북 없이 `.ipa`/`.aab`를 만들려면 `.github/workflows/build-native.yml` 또는 Codemagic을 사용합니다(자세한 절차는 스토어 제출 키트 §5·§6).

아이콘·스플래시 재생성:

```bash
node scripts/make-native-assets.mjs
node scripts/make-store-shots.mjs
```

## 계산 기준 (화면에도 그대로 표시)

- 4기둥·십신·대운·공망: `manseryeok` 2.0.0 (KASI 절입표, 1800~2300)
- 연주·월주는 절입 순간, 일주는 자정, 시주는 진태양시(옵션)
- 진태양시: 경도 + 균시차 + 과거 표준시·서머타임(1987·88)
- 야자시 3관법(midnight / jasi / splitJasi), 삼주(시각 모름) 모드
- 지장간·12운성·신살은 앱 자체 규칙표(포태법 양간 순행·음간 역행, 삼합 기준 신살)

## 권한

iOS `Info.plist`와 Android `AndroidManifest.xml` 모두 위치·카메라·마이크·연락처·사진 권한을 요청하지 않습니다.
Android 권한은 `INTERNET` 하나뿐입니다(정적 자산 로딩용).

## 고지

전통 명리학 기반 자기성찰·참고용입니다. 의료·재무 등 중요한 결정을 단정하지 않습니다.
