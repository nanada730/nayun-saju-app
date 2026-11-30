# 달빛사주 (Dalbit Saju)

달빛 한지 톤(아이보리·먹빛·금색)의 사주 앱. 만세력 4기둥·오행·오늘의 운세를 **근거와 함께** 보여 주고,
입력한 생년월일시는 기기(localStorage)에만 저장합니다. 서버·로그인·광고·분석 도구 없음.

- 웹/PWA 라이브: https://nayun-saju.nanada730.workers.dev
- 개인정보처리방침: https://nayun-saju.nanada730.workers.dev/privacy.html
- 이용약관: https://nayun-saju.nanada730.workers.dev/terms.html
- 스토어 제출 키트: `../documents/saju-store-launch-kit-2026-11-30.md`

## v2.0.1 — QA(P0·P1) 수정

2026-11-30 QA 리포트의 P0 2건 + P1 10건과 주요 오탈자를 반영했습니다. (자세한 내역: 커밋 메시지)

- **P0-1 궁합 판정**: 점수·구간·요약이 한 곳에서만 나옵니다. 판정은 읽기 전용 배지(`이 궁합의 참고 지수`)로 보여 주고,
  추천/보류/비추천 버튼은 `다른 구간 설명 보기`로 바뀌어 일반 설명만 덧붙입니다(이 궁합의 판정은 그대로 표시).
- **P0-2 오늘의 조언**: 최대 2개, 우선순위(강한 관계 → 신살 → 십성)와 상충 태그(`사람 만나기 ↑/↓`, `나가기/정리`) 필터로
  한 화면에 정반대 조언이 나오지 않습니다.
- **P1-1 조사**: `와/과·은/는·을/를·으로/로`를 `josa()` 하나로 통일(ㄹ 받침 예외 포함), 생성 문장 전체를 검사하는 회귀 테스트 추가.
- **P1-2 30일 캘린더**: 날짜를 고르면 시간대 흐름·흐름·조언이 그날 기준으로 다시 계산되고 섹션 제목도 `12월 11일의 …`로 바뀝니다.
  (행운의 색·방향은 내 사주를 보완하는 값이라 날짜와 무관함을 화면에 밝힘)
- **P1-3 캘린더 월 구분**: 달마다 월 머리글과 요일 줄을 두어 11월→12월 넘어가는 지점을 보여 줍니다.
- **P1-4 시간대 6구간**: 시진 두 개씩(인·묘 03–07 … 자·축 23–03)으로 묶어 라벨·지지·시간이 서로 맞습니다.
- **P1-5 입력 오류**: 음력 오류를 고치면 오류 문구가 즉시 사라지고, 변환 안내는 `… 기준으로 계산됩니다`로 다듬었습니다.
- **P1-6 글꼴**: Pretendard·나눔명조(400/700)·한자 65자 보조 글꼴을 `public/fonts`에 번들(`@font-face`, `font-display: swap`). 기기와 무관하게 같은 모양.
- **P1-7 버전**: `src/lib/version.ts`의 `APP_VERSION 2.0.1` 하나를 푸터·프로필·빌드가 함께 씁니다. 계산 기준은 `RULESET_VERSION 2.2`로 분리.
- **P1-8 내부 용어**: `DAY_MASTER/GROUP_READING`, `midnight/jasi/splitJasi`, `일 경계: 미적용` 배지를 한글 문구로 정리(삼주 모드에서는 배지 숨김).
- **P1-9 다중 탭**: `storage` 이벤트 동기화 + 저장 시 현재 localStorage와 병합해, 다른 탭에서 저장한 프로필이 사라지지 않습니다.
- **P1-10 궁합 구분자**: 금색 `✕` 대신 얇은 구분선(모바일에서는 가로선)으로 바꿔 삭제 버튼으로 보이지 않습니다.
- **P1-11 방침·약관**: 링크가 네이티브 WebView의 앱 화면을 덮지 않도록 앱 안 모달(iframe)로 열고 `새 창에서 열기`를 함께 둡니다.
- 오탈자: `칼단단한 쇠` 구분자, `30일월요일` 띄어쓰기(날짜/요일 분리), `– 0` → `변화 없음`, 역행 대운 `출생 전 이전 절까지`, `% 지남.` 마침표, 오행 표현 `균형` 통일.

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
src/lib/text.ts        한국어 조사(josa) 유틸 — 모든 문장 조립이 이 함수를 씁니다
src/lib/version.ts     앱 버전(2.0.1)·계산 기준 버전(2.2) 한 곳 관리
src/components/*       명식 · 풀이 · 오행 · 오늘 · 궁합 · 프로필 · 입력 폼 · 약관 모달
public/fonts/          Pretendard·나눔명조·한자 보조 글꼴(woff2, OFL)
public/privacy.html    개인정보처리방침 (스토어 제출용 · 앱 안에서도 링크)
public/terms.html      이용약관
public/                manifest, SVG/PNG 아이콘, 서비스 워커
scripts/verify.mjs     헤드리스 브라우저 검증(로컬·라이브 공용)
scripts/verify-qa.mjs          QA P0/P1 항목 검증(로컬·라이브 공용)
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
npm test          # 계산 단위 테스트 43개 (manseryeok 검증값 대조 + v2.0 계산 + QA 회귀)
npm run build     # tsc --noEmit && vite build
node scripts/verify.mjs                                   # 로컬 dist 검증
node scripts/verify-v2.mjs                                # v2.0 기능 5종 클릭 검증(로컬)
node scripts/verify-qa.mjs                                # QA P0/P1 검증(로컬)
BASE_URL=https://nayun-saju.nanada730.workers.dev node scripts/verify-v2.mjs   # 라이브 v2.0 검증
BASE_URL=https://nayun-saju.nanada730.workers.dev node scripts/verify-qa.mjs    # 라이브 QA 검증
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
