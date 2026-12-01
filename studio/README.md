# 🎬 해무리 콘텐츠 스튜디오 (haemuri-studio)

해무리(@haemuri.saju) 제작용 웹 스튜디오. 한 배포에 두 화면이 들어 있습니다.

- **`/` — AI 사주 무료 강의 다시보기 페이지**: 나윤님이 보낸 화면 녹화 3개(총 4분 18초)에 나온 구성·디자인·글귀·흐름을 그대로 옮긴 시청 페이지. 검은 바탕 · 금색 띠 · 2.06:1 무대 · 오른쪽 기둥(선물 리스트 ↔ 매출 포스터 · 강사 화면) · 장면별 나레이션. 소스는 `src/replica/`.
- **이전 `/` (해무리 스튜디오 v2 · AI 컨셉 빌더)**: 소스는 `src/App.tsx`, `src/components/`에 그대로 남아 있지만 지금 메인에는 연결되어 있지 않습니다.
- **`/studio.html` — 콘텐츠 스튜디오**: 사주 5대 카테고리 **20주제**로 **릴스·쇼츠 세로 영상(9:16)**, **인스타 카드뉴스 5장(4:5)**, **스레드·인스타·블로그 글**을 뽑는 기존 화면. 맞춤 사주(만세력)·자유 편집 포함.

- 라이브(GitHub Pages): **https://nanada730.github.io/nayun-saju-app/** · **/nayun-saju-app/studio.html**
- 라이브(Cloudflare Workers, v1 시점): https://haemuri-studio.nanada730.workers.dev
- 본 서비스: https://nayun-saju.nanada730.workers.dev (`해무리` 사주 앱)
- 브랜드: `해무리` · `@haemuri.saju`
- 배포: Cloudflare Workers (정적 자산, 서버·로그인·DB 없음)

> 일반 사용자에게 노출하지 않는 내부 제작 툴입니다. `noindex, nofollow` 설정.


## `/` — AI 사주 무료 강의 다시보기 (레퍼런스 재구현)

화면 녹화 3개(`attachments/2026-12-01/ScreenRecording_12-01-2026 13-51-22_1-*`)의 화면 구성을 그대로 옮긴 페이지입니다.
영상은 한 편으로 이어지며, 1170×2532 세로 녹화를 가로로 튼 2.06:1 화면입니다.

| 파일 | 역할 |
|---|---|
| `src/replica/config.ts` | 브랜드 설정(`BRAND_PRESET`: `haemuri` / `reference`)과 이미지 경로 |
| `src/replica/script.ts` | 장면 11개 타임라인(총 4분 18초) · 나레이션 대사 · 자막 문구 |
| `src/replica/stage.tsx` | 무대 — 금색 띠 · 장면 전환 · 안내 띠 · 포인터 · 자막 띠 |
| `src/replica/scenes/slides.tsx` | 슬라이드 5장 (오늘 가져갈 두 가지 / 어려울까 봐 / 저만 믿으라고 / 마우스로 딸깍 / AI 사주 전문가 만들기) |
| `src/replica/scenes/sellerApp.tsx` | 판매자 앱 화면 6단계 (컨셉 → 성별·스타일 → 색 → 인물 업로드 → 스타일 → AI 인물 생성) |
| `src/replica/rail.tsx` | 오른쪽 기둥 — 선물 리스트 / 매출 포스터 13초 교대 + 강사 화면 |
| `src/replica/Replica.tsx` | 페이지 · 재생 컨트롤 · 목차 · 선물 · 신청 안내 |
| `public/replica/*.jpg` | 생성한 인물·이미지 8종 (손·여자아이·방패·엠블럼·강사 2컷·한복 인물 2컷) |

- 글자는 `public/fonts/PretendardVariable.woff2`(HaemuriSans)를 씁니다.
- 음성은 Web Speech API(ko-KR)로 장면별 대사를 읽습니다. 브라우저에 한국어 음성이 없으면 자막만 나옵니다.
- 브랜드 표기는 `config.ts`의 `BRAND_PRESET` 값 하나로 바꿉니다. (`reference` = 녹화본 표기 그대로)
- 레이아웃은 무대 폭 기준 `cqi` 단위라, 창 크기가 달라져도 같은 비율로 줄고 늘어납니다.

## 두 화면 (한 배포)

| 경로 | 화면 | 소스 |
|---|---|---|
| `/` | **해무리 스튜디오 v2** — AI 컨셉 빌더(01 컨셉 → 02 이름 → 03 스타일 → 04 세부 → 05 사진·표정 → 06 말투·대본) + 인물 보관함 + 9:16 미리보기·녹화 | `src/App.tsx`, `src/components/`, `src/lib/`, `src/render/`, `src/hooks/` |
| `/studio.html` | **콘텐츠 스튜디오** — 5대 카테고리 20주제 · 맞춤 사주(만세력) · 릴스/카드뉴스/글 산출물 · 문구 자유 편집 | `src/studio/` |

- 두 화면은 서로 링크로 오갑니다: v2 `사주 콘텐츠 스튜디오` 화면의 `기존 콘텐츠 스튜디오` 링크, 콘텐츠 스튜디오 상단 `✦ AI 컨셉 빌더`.
- 두 화면은 각자 `styles.css`를 쓰는 별도 진입점입니다(빌드 시 CSS·JS가 분리됨).
- 팩 데이터(20주제)는 한 벌입니다: `src/studio/lib/pack.generated.ts`(생성 원본)를 v2 카탈로그(`src/lib/catalog.ts`)도 그대로 가져다 씁니다.

## v2 — AI 컨셉 빌더 (01~06)

| 단계 | 내용 |
|---|---|
| 01 컨셉 | 10개 카테고리 · 40개 컨셉 카드 (대상·고민·특·톤·키워드), 검색 |
| 02 이름 | 한 줄 인물 이미지 설명 → 닉네임 6개 추천(AI 키 없으면 로컬 추천) → 최종 확정 |
| 03 스타일 | 성별 · 연령대 · 표현방식(실사/웹툰/3D) · 16개 스타일 카테고리 48장 |
| 04 세부 | 팬톤 팔레트 10종 + 5색 HEX 직접 수정, 얼굴 특징 조합 30종, 개별 조정 |
| 05 사진·표정 | 아바타 6종/업로드 · 표정 5종 · 장면(얼굴/상반신) · (AI 키 있으면 실시간 생성) |
| 06 말투·목소리 | 말투 4종 · TTS 미리놌기 · 릴스 대본 생성·편집 |
| 우측 | 9:16 Canvas 미리보기 · 자막 넘기기 · 요약 · MediaRecorder로 영상 저장 |
| 보관함 | 인물 `localStorage` 저장·불러오기·복제·삭제 (이 기기에만) |

새 의존성은 없습니다(React 19만). Gemini/OpenAI 키는 `계정 · AI 설정`에서 브라우저에만 저장되고, 키가 없으면 전부 로컬 추천·Canvas·Web Speech로 동작합니다.

## 콘텐츠 스튜디오 (studio.html) — 무엇을 하나

| 단계 | 내용 |
|---|---|
| 1. 카테고리 | ① 연애·사랑 ② 가족·관계 ③ 직장·진로 ④ 재물·돈운 ⑤ 2027 신년운세 |
| 2. 주제 | 카테고리별 4주제 = 20주제 (다나피클 템플릿 팩 v1.0 문구 그대로) |
| 3. 맞춤 사주(선택) | 생년월일시 → 만세력(`manseryeok` 2.0.0)으로 명식 계산 → 같은 주제가 내 일주·오행·십성·대운 문장으로 바뀜 |
| 출력 | ① 영상 ② 카드뉴스 ③ 글 |

### ① 릴스·쇼츠 (1080×1920)
- Canvas 모션: 밤하늘 그라데이션 · 별빛 파티클 · 오로라 · 카드 전환 · 자막 순차 등장 · 진행 바
- `MediaRecorder` + `canvas.captureStream` → **WebM(사파리는 MP4)** 다운로드, 20~25초
- 배경음은 Web Audio로 그 자리에서 합성 (저작권·유료 음원 없음)
- 나레이션은 Web Speech API로 **미리보기 재생** + `나레이션 대본 복사` (브라우저가 TTS 소리를 파일로 내보내지 않아 저장 영상에는 배경음만 들어갑니다 — 릴스/캡컷에서 TTS를 입히는 방식)
- 녹화가 안 되는 브라우저는 장면별 **프레임 PNG** 대안

### ② 카드뉴스 (1080×1350, 5장)
표지 → 본문 3장 → CTA. 개별 PNG / 5장 일괄 저장. 푸터는 팩 규격(`해무리 · @haemuri.saju · 같은 사주엔 같은 답`, `01 / 05`).

### ③ 글
- 스레드: 팩 본문 + 댓글 유도 질문 + 앱 링크 (300자 이상)
- 인스타 캡션: 카드 문구 연결 + 해시태그
- 네이버 블로그 초안: 김나윤 님 말투(짧은 줄바꿈, `~했답니다`)로 700자 이상, 복사해서 다듬어 쓰는 용도

### 공통
- **자유 편집**: 릴스 자막 5장면 / 카드 문구 5장을 고치면 미리보기에 즉시 반영
- **금지어 자동 검사**: `적중 · 소름 · 대박 · 100% · 보장 · 무조건 · 악운 · 재앙 · 운명 · 우울증 · 대운 터` 0건 표시
- 모든 글은 앱 링크(`nayun-saju.nanada730.workers.dev`)로 연결
- 입력한 생년월일은 **브라우저 안에서만** 계산하고 저장·전송하지 않습니다

## 구조

```
index.html            /            → src/main.tsx                (v2)
studio.html           /studio.html  → src/studio/main.tsx         (콘텐츠 스튜디오)

src/                  해무리 스튜디오 v2 (AI 컨셉 빌더)
  App.tsx             3단 레이아웃(좌 메뉴 · 중앙 6단계 빌더 · 우 9:16 미리보기)
  main.tsx            v2 진입점
  styles.css          한지·크림 에디토리얼 테마
  components/         Sidebar · TopBar · ConceptBuilder · steps/01~06 · ContentStudio · VideoStage · PersonLibrary · SettingsPanel · ui · PlumBranch
  lib/                concepts(40) · styles(스타일 48 · 팔레트 10 · 얼굴조합 30 · 말투 4 · 아바타 6) · nickname · ai(Gemini/OpenAI 선택) · prompt · script · storage(localStorage) · catalog(팩은 ../studio/lib/pack.generated 재사용)
  render/             인물 프레임 렌더(draw.ts) · 표정 5종/장면 크롭(expressions.ts)
  hooks/              useImageSource (아바타/업로드 로드)

src/studio/           콘텐츠 스튜디오 (studio.html)
  App.tsx             카테고리 → 주제 → 맞춤 사주 → 릴스/카드/글
  components/         SajuForm · VideoStage · CardStage · TextStage · Editor
  lib/
    pack.generated.ts   다나피클 템플릿 팩 20주제 (자동 생성)
    catalog.ts          카테고리 5종 메타 + 주제 조회
    compose.ts          주제 → 영상 장면 · 카드 5장 · 글 3종
    chart.ts            맞춤 사주(명식 요약 + 카테고리별 문장 3개)
    engine.ts/data.ts/readings.ts/text.ts   해무리 본 앱 만세력 엔진 (복사)
    text-rules.ts       금지어 · 길이 · 링크 규칙
    audio.ts / recorder.ts   나레이션 · 녹화 · PNG 저장
  render/
    draw.ts             캔버스 그리기 (영상 프레임 · 카드)
    timeline.ts         장면 시간 수학 (순수 함수, 단위 테스트)
    fonts.ts            나눔명조 · 프리텐다드 로딩

scripts/
  build-pack.mjs      docs/ 팩 마크다운 → pack.generated.ts 파서
  verify-live.mjs     라이브 브라우저 검증 50항목
docs/haemuri-5category-templates.md   원본 팩
public/avatars/       v2 인물 아바타 6종 (+ female-elder-jade)
```

## 개발·배포

```bash
npm install
npm run dev          # http://127.0.0.1:5173
npm test             # 단위 테스트 31개
npm run build        # tsc --noEmit + vite build
npx wrangler deploy  # Cloudflare Workers (계정 nanada730)

# GitHub Pages 서브패스 배포 (https://nanada730.github.io/nayun-saju-app/)
bash scripts/deploy-pages.sh   # PAGES_BASE 빌드 → gh-pages 브랜치 force push
```

팩 문구가 갱신되면:

```bash
# docs/haemuri-5category-templates.md 교체 후
node scripts/build-pack.mjs   # 20주제 파싱·검증 → src/studio/lib/pack.generated.ts (v2도 같은 파일 사용)
```

## 검증 (2026-12-01)

- **`npx tsc --noEmit` 오류 0건 · `npm run build` 성공** — 두 진입점(`index.html` · `studio.html`)이 한 번에 빌드되고 CSS/JS가 분리됩니다 (`dist/assets/main-*.css` 26.9KB, `studio-*.css` 12.7KB, JS 156KB+164KB+공용 223KB).
- **두 화면 서버 렌더 점검 13항목 통과** — v2(App·사이드바 4메뉴·01 컨셉·우측 미리보기)와 콘텐츠 스튜디오(브랜드·카테고리·주제·맞춤 사주·산출물 탭·상호 링크) 모두 예외 없이 렌더.
- **단위 테스트 31개 통과** — 팩 20주제 구조·금지어 0건·TTS 규칙, 생성물(5장면/5장, 15~30초, 스레드 300~470자, 블로그 700자↑), 맞춤 사주(일주 일치·오행 합계·사람별 문장 차이), 타임라인 수학
- **라이브 브라우저 검증 50항목 통과** (`node scripts/verify-live.mjs`) — 카테고리 5종 전환, 주제 20종, 영상 프레임 렌더/재생 변화, WebM 녹화(8.7MB), 카드 PNG 1080×1350 저장, 글 3종·복사(클립보드), 맞춤 사주 계산·반영, 모바일 390×844 가로 스크롤 0, 콘솔·페이지 오류 0
- 대표 화면: `downloads/haemuri-studio-main.png` · `haemuri-studio-output.png` (모바일 `-mobile.png`, 글 `-text.png`) — 2026-12-01 이전(v1) 화면 기준입니다.

## 참고

- 카드·영상 문구는 `docs/haemuri-5category-templates.md`(다나피클 5대 카테고리 템플릿 팩 v1.0)를 그대로 씁니다.
- 맞춤 사주 모드는 팩 문구를 지우지 않고 **명식에서 나온 문장만 한 줄씩 더합니다**(카드 02·03·04, 영상 컷2·컷3).
- 만세력 엔진은 해무리 본 앱 v4.0.0의 `manseryeok` 2.0.0 계산부를 공유합니다.
- v2 05단계 아바타는 `public/avatars/`의 7개 PNG(`female-hanbok-navy`, `female-modern-office`, `female-webtoon-plum`, `female-elder-jade`, `male-3d-jade`, `male-doryeong-moon`, `male-sansa-tea`)를 씁니다. 파일이 없으면 화면이 깨지지 않고 그라디언트 대체 그림으로 내려갑니다.
- v2 AI 기능(Gemini/OpenAI 키)은 `계정 · AI 설정`에서 브라우저에만 저장되고, 키가 없으면 전부 로컬 추천·Canvas·Web Speech로 동작합니다.
