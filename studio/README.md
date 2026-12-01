# 🎬 해무리 콘텐츠 스튜디오 (haemuri-studio)

사주 5대 카테고리 **20주제**를 고르면 **릴스·쇼츠 세로 영상(9:16)**, **인스타 카드뉴스 5장(4:5)**, **스레드·인스타·블로그 글**이 한 번에 나오는 설치 없는 웹 스튜디오.

- 라이브: **https://haemuri-studio.nanada730.workers.dev**
- 본 서비스: https://nayun-saju.nanada730.workers.dev (`해무리` 사주 앱)
- 브랜드: `해무리` · `@haemuri.saju`
- 배포: Cloudflare Workers (정적 자산, 서버·로그인·DB 없음)

> 일반 사용자에게 노출하지 않는 내부 제작 툴입니다. `noindex, nofollow` 설정.

## 무엇을 하나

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
src/lib/
  pack.generated.ts   다나피클 템플릿 팩 20주제 (자동 생성)
  catalog.ts          카테고리 5종 메타 + 주제 조회
  compose.ts          주제 → 영상 장면 · 카드 5장 · 글 3종
  chart.ts            맞춤 사주(명식 요약 + 카테고리별 문장 3개)
  engine.ts/data.ts/readings.ts/text.ts   해무리 본 앱 만세력 엔진 (복사)
  text-rules.ts       금지어 · 길이 · 링크 규칙
  audio.ts            배경음 합성 + 나레이션
  recorder.ts         WebM/MP4 녹화 · 프레임 PNG
src/render/
  draw.ts             캔버스 그리기 (영상 프레임 · 카드)
  timeline.ts         장면 시간 수학 (순수 함수, 단위 테스트)
  fonts.ts            나눔명조 · 프리텐다드 로딩
scripts/
  build-pack.mjs      docs/ 팩 마크다운 → pack.generated.ts 파서
  verify-live.mjs     라이브 브라우저 검증 50항목
docs/haemuri-5category-templates.md   원본 팩
```

## 개발·배포

```bash
npm install
npm run dev          # http://127.0.0.1:5173
npm test             # 단위 테스트 31개
npm run build        # tsc --noEmit + vite build
npx wrangler deploy  # Cloudflare Workers (계정 nanada730)
```

팩 문구가 갱신되면:

```bash
# docs/haemuri-5category-templates.md 교체 후
node scripts/build-pack.mjs   # 20주제 파싱·검증 → src/lib/pack.generated.ts
```

## 검증 (2026-12-01)

- **단위 테스트 31개 통과** — 팩 20주제 구조·금지어 0건·TTS 규칙, 생성물(5장면/5장, 15~30초, 스레드 300~470자, 블로그 700자↑), 맞춤 사주(일주 일치·오행 합계·사람별 문장 차이), 타임라인 수학
- **라이브 브라우저 검증 50항목 통과** (`node scripts/verify-live.mjs`) — 카테고리 5종 전환, 주제 20종, 영상 프레임 렌더/재생 변화, WebM 녹화(8.7MB), 카드 PNG 1080×1350 저장, 글 3종·복사(클립보드), 맞춤 사주 계산·반영, 모바일 390×844 가로 스크롤 0, 콘솔·페이지 오류 0
- 대표 화면: `downloads/haemuri-studio-main.png` · `haemuri-studio-output.png` (모바일 `-mobile.png`, 글 `-text.png`)

## 참고

- 카드·영상 문구는 `docs/haemuri-5category-templates.md`(다나피클 5대 카테고리 템플릿 팩 v1.0)를 그대로 씁니다.
- 맞춤 사주 모드는 팩 문구를 지우지 않고 **명식에서 나온 문장만 한 줄씩 더합니다**(카드 02·03·04, 영상 컷2·컷3).
- 만세력 엔진은 해무리 본 앱 v4.0.0의 `manseryeok` 2.0.0 계산부를 공유합니다.
