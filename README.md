# 달빛사주 (Dalbit Saju) v3.1.1

크림 바탕·순백 카드·딥네이비 히어로의 사주 앱. **달빛 토끼 도사** 캐릭터가 만세력 4기둥·오행·오늘의 운세·궁합을
쉬운 말로 읽어 주고, 궁금하면 `왜? (명리 근거 보기)`로 근거를 펼쳐 볼 수 있습니다.
입력한 생년월일시는 기기(localStorage)에만 저장합니다. 서버·로그인·광고·분석 도구 없음.

- 웹/PWA 라이브: https://nayun-saju.nanada730.workers.dev
- 개인정보처리방침: https://nayun-saju.nanada730.workers.dev/privacy.html
- 이용약관: https://nayun-saju.nanada730.workers.dev/terms.html
- 스토어 제출 키트: `../documents/saju-store-launch-kit-2026-11-30.md`

## v3.1.1 (build 6) — 검수 P0 수정 (실명 제거 · 유료 본문 고유화 · 문구/로직)

- 실명 노출 제거: 미리보기 문구·앱 푸터를 브랜드명(`달빛사주`)으로. 법적 고지(privacy/terms)만 운영자 표기 유지.
- 잠금 블록: 자리표시 문장 제거, **실제 리포트 첫 두 줄**을 블러로. `aria-hidden` + `user-select: none`, 파트마다 질문형 후킹 노출.
- 유료 본문: 재물 01·02, 궁합 01·02, 올인원 01~03을 무료 문장 재사용 없이 재작성. 재물 02(새는 구멍)·03(일과 3년 로드맵) 목차와 본문 일치.
- 문구·로직 13건: `날의 해`→`해`, `결을 가진`, 파트 번호·분량 단위 단일화, 12개월 문장 다변화(`오늘` 제거), 좋은 달/조심할 달을 같은 정렬 함수에서 생성, 조사(은/는·과/와) 수정, 궁합 구간명 `잘 맞춰 가는 편 / 노력이 필요한 편 / 결이 다른 편`.
- 전환 동선: 상세 시트 하단 고정 바를 주 CTA로, 공유 카드에 `@dalbit.saju` 핸들, 궁합 카드 상대 이름 기본 가림(`나 × OO`).

## v3.1.0 (build 5) — 수익화 구조 · 인스타 공유 카드 · 일간 캐릭터

인스타 반응 조사와 수익화·티저 UI 리서치(다나 피클) 두 리포트를 바탕으로, **궁금증을 유발하되 문장을 자르지 않는** 유료 구조와
**PNG 공유 카드 3종**을 넣었습니다. 계산 엔진·정확도·약관·v3.0 UI는 그대로입니다.

**무료는 완결, 유료는 제목·분량만**
- 무료: 오늘의 운세·명식·오행·궁합·풀이의 모든 문장을 **완결된 3문장 맛보기**로 그대로 제공(중간 자르기 없음).
- 유료 심화 4종(풀이·궁합 탭 하단 + 전용 `프리미엄 리포트` 시트):
  - ① 2027 신년 대운 리포트 **9,900원** (`성수기 · 12~1월` 배지 · 열두 달 지도 + 좋은 달 3 + 조심할 달 2)
  - ② 내 재물·직업 딥 리포트 **3,900원** (돈의 그릇 · 새는 구멍 · 3년 로드맵)
  - ③ 연애·궁합 심화 리포트 **3,900원** (끌리는 사람 · 인연의 때 · 오래 가는 약속 3 / 두 사람을 넣으면 기질 지도·부딪히는 구조)
  - ④ 인생 총운 올인원 3종 **29,900원** (인생의 결 · 10년 지도 · 사람과 사랑 · 전환점 3 · 2027 열두 달)
- 잠금 블록 = **선명한 소제목 + 분량 배지(`심화 3파트` 등) + 질문형 후킹 + 읽을 수 없는 블러(blur 6.5px) + 가격 CTA**.
  블러 안에 세일즈 문장을 넣지 않고, 안내는 버튼 아래 한 줄로만 둡니다.
- 결제 버튼 → **상품 상세 시트**(포함 내용·목차·분량·청약철회/참고용 고지·"정식 출시 시 인앱결제로 열려요") + 작은
  **`기획자 미리보기 잠금 해제`(체험 토글)**. 켜면 실제 심화 내용 전체가 열리고, 상태는 이 기기에만 저장됩니다.
  스토어 출시 전이므로 **실제 결제·청구는 없습니다**(버튼 비활성 + 안내).

**인스타 공유 카드 3종 (Canvas → PNG, 서버 전송 없음)**
- 오늘 탭 1080×1920 · 풀이(일간 캐릭터) 1080×1350 · 궁합 1080×1350. `navigator.canShare({files})`면 공유 시트, 아니면 다운로드,
  네이티브 WebView에서는 미리보기를 길게 눌러 저장하도록 안내.
- **생년월일시는 기본 마스킹**(`19••.••.•• · 시각 비공개`), 이름은 `내 이름 표시`를 켤 때만. 하단 고정 문구 `달빛사주 · 같은 사주엔 같은 답 · 광고 없음`.

**일간 10 캐릭터 · 미니 테스트 칩**
- 풀이 상단에 `큰나무·덩굴·해·촛불·산·밭·칼·보석·바다·샘물` 캐릭터 한 줄 + `재물그릇 스타일 · 매력 포인트 · 올해의 한 단어` 칩(펼치면 원국 근거).
- 모든 문장·점수·칩은 규칙표에서 결정적으로 계산합니다(난수 없음, 같은 사주=같은 답).

**검증**
- `npm test` 76개 통과(계산 43 + v3 10 + v3.1 23)
- `node scripts/verify-v31.mjs` 59항목(잠금 블록·상품 시트·미리보기·공유 카드 규격/마스킹·금지어·콘솔/페이지 오류 0) 통과
- 기존 `verify.mjs`·`verify-v2.mjs`·`verify-v3.mjs`·`verify-qa.mjs`도 모두 통과

## v3.0.0 — 캐릭터·카드 UI 전면 개편 + 다정한 구어체

"전체 디자인이 틀이 없고 단조롭다" + "해석이 어렵다"는 피드백에 맞춰 화면과 문장을 다시 만들었습니다.
계산 엔진(`manseryeok` 2.0.0)·삼주 모드·30일 캘린더·`josa()`·v2.0.1 P0/P1 수정은 그대로입니다.

**디자인**
- 크림 바탕 `#F7F3EA` + 순백 카드 `#FFFFFF`(1.5px 테두리·입체 그림자) + 딥네이비/인디고 `#1E2646` 히어로 카드
- 마스코트 **달빛 토끼 도사** 3종(`public/illustrations/today·reading·compat.webp`, 총 39KB)을 히어로 원형 액자에 배치
- 히어로마다 말풍선 한 마디("오늘은 이런 날이에요", "이게 네 여덟 글자야" …)
- 오행 컬러 배지: 목 에메랄드 `#2E9E7A` · 화 코랄 `#F1655A` · 토 앰버 `#DFA02B` · 금 골드 `#C9A227` · 수 코발트 `#3A5BD9`
- 하단 탭바를 떠 있는 **독(dock)** 형태로: 활성 탭은 네이비 알약 + 금색 라벨

**해석**
- 본문에서 비견·겁재·식신·상관·편재·정재·편관·정관·편인·정인·신살 이름을 모두 제거(테스트로 고정).
  용어는 `왜? (명리 근거 보기)` 접기 안에서만 나옵니다. 명식 탭도 `명식의 숨은 정보 보기`를 열어야 십성·지장간·12운성·신살이 보입니다.
- 문장을 전부 `~해요체`로 다시 씀(일간 10종·십성 10종·오행 5종·신살 10종·일지 12종·대운 10구간)
- **풀이 탭 4대 질문 카드**: ① 나는 어떤 사람?(겉모습/속마음·강점·솔직한 약점·다정한 한 마디) ② 돈과 일(버는 방식·새는 구멍·맞는 일) ③ 연애와 인간관계(끌리는 사람·반복 패턴·조심할 점) ④ 대운 & 올해(달릴 때/다질 때 한 줄 결론)
- **오늘 탭**: 점수·시진 그래프·30일 캘린더 유지 + `오늘 딱 이것만` 카드(꼭 해볼 1가지 / 피할 1가지, 조언 태그에서 파생돼 서로 어긋나지 않음)
- **궁합 탭**: 대화 템포·서운해지는 포인트·화해 팁을 오행·지지 관계로 만들어 현실적인 예시로 제시(단정·결혼 날짜 표현 없음)

**검증**
- `npm test` 53개(계산 43 + v3 용어·행동팁·궁합 예시 10)
- `node scripts/verify-v3.mjs` 59항목, `verify.mjs` 57항목, `verify-v2.mjs`, `verify-qa.mjs` 37항목 모두 통과(콘솔/페이지 에러 0)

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
src/lib/readings.ts    해석 문구(일간 10종·십성·오행·일지·신살) + 용어→일상 말 표(PLAIN_*)
src/lib/voice.ts       v3 문장 조립(네 질문 카드·오늘 해볼/피할·궁합 관계 예시)
src/lib/engine.ts      manseryeok 래퍼 + 오행 분석 + 오늘의 운세 + 풀이 조립
src/lib/forecast.ts    v2.0 — 시간대 흐름·30일 캘린더·대운 D-day·올해 세운·궁합 점수
src/lib/profiles.ts    localStorage 프로필 저장/전환
src/lib/text.ts        한국어 조사(josa) 유틸 — 모든 문장 조립이 이 함수를 씁니다
src/lib/version.ts     앱 버전(2.0.1)·계산 기준 버전(2.2) 한 곳 관리
src/components/*       명식 · 풀이 · 오행 · 오늘 · 궁합 · 프로필 · 입력 폼 · 약관 모달 · 히어로(Hero)
public/illustrations/  달빛 토끼 도사 캐릭터 3종(webp)
public/fonts/          Pretendard·나눔명조·한자 보조 글꼴(woff2, OFL)
public/privacy.html    개인정보처리방침 (스토어 제출용 · 앱 안에서도 링크)
public/terms.html      이용약관
public/                manifest, SVG/PNG 아이콘, 서비스 워커
scripts/verify.mjs     헤드리스 브라우저 검증(로컬·라이브 공용)
scripts/verify-qa.mjs          QA P0/P1 항목 검증(로컬·라이브 공용)
scripts/verify-v3.mjs          v3 카드 UI·네 질문 카드·용어 제거 검증 + 스크린샷(로컬·라이브 공용)
scripts/shots-v3.mjs           탭별 화면 캡처(로컬 dist)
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
npm test          # 단위 테스트 53개 (manseryeok 검증값 대조 + v2.0 계산 + QA 회귀 + v3 용어/문장)
npm run build     # tsc --noEmit && vite build
node scripts/verify.mjs                                   # 로컬 dist 검증
node scripts/verify-v2.mjs                                # v2.0 기능 5종 클릭 검증(로컬)
node scripts/verify-qa.mjs                                # QA P0/P1 검증(로컬)
BASE_URL=https://nayun-saju.nanada730.workers.dev node scripts/verify-v2.mjs   # 라이브 v2.0 검증
BASE_URL=https://nayun-saju.nanada730.workers.dev node scripts/verify-qa.mjs    # 라이브 QA 검증
node scripts/verify-v3.mjs                                                      # v3 검증(로컬)
BASE_URL=https://nayun-saju.nanada730.workers.dev node scripts/verify-v3.mjs     # 라이브 v3 검증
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
