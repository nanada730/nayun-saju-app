# 사주의점 Seller — 해무리 스튜디오 (haemuri-studio)

사주 콘텐츠를 파는 사람이 쓰는 **판매자 앱**입니다. 화면 구성은 나윤님이 보낸 화면 녹화(0:52~)에 나온 실제 판매자 프로그램을 그대로 옮겼습니다.
한 배포에 두 화면이 들어 있습니다.

- **`/` — 사주의점 Seller (판매자 앱)**: 좌측 메뉴 9개 탭 · 가운데 「AI 상황 스튜디오」 7단계 · 오른쪽 9:16 미리보기 · 목소리까지 담은 MP4 생성. 소스는 `src/app/`.
- **`/studio.html` — 콘텐츠 스튜디오**: 사주 5대 카테고리 20주제로 릴스·카드뉴스·글을 뽑는 기존 화면. 소스는 `src/studio/`.

- 라이브(GitHub Pages): **https://nanada730.github.io/nayun-saju-app/** · **/nayun-saju-app/studio.html**
- 본 서비스(해무리 사주 앱): https://nayun-saju.nanada730.workers.dev
- 배포: `bash scripts/deploy-pages.sh` (GitHub Pages) · `npm run deploy` (Cloudflare Workers)
- 일반 사용자에게 노출하지 않는 내부 제작 툴입니다. `noindex, nofollow`.
- 판매·주문·정산·광고 성과에는 **샘플 데이터를 넣지 않습니다.** 판매를 시작하기 전에는 모든 값이 0건·0원·빈 상태로 보이고, 실제 주문이 들어올 때만 채워집니다.

## `/` — 판매자 앱 화면 구성

```
┌──────────────────────────────────────────────────────────────┐
│ 사주의점  [Seller]   AI 컨셉 만들기                      🔔 │  상단 바
├──────────┬───────────────────────────────┬───────────────────┤
│ 상품      │ 01 콘셉트 (10카테고리·50콘셉트) │ 내 영상 미리보기   │
│  내 상품  │ 02 이름 (중복 확인·확정)        │  세로 9:16        │
│  AI 컨셉  │ 03 성별·연령·표현방식·스타일     │  ─ 인물/사진      │
│  조합     │ 04 PERSONAL COLOR (팔레트)      │  ─ 자막           │
│  사연검수 │ 05 인물 표정 5종 (생성 진행)     │ 자막 넣기 보기     │
│ 판매      │ 06 말투·목소리 (대본·TTS)        │ 릴스 만들기        │
│ 마케팅    │                               │                   │
│ 김나윤님   │                               │                   │
├──────────┴───────────────────────────────┴───────────────────┤
│ ● 텍스트 생성을 만들면 릴스를 만들 수 있습니다      자동 저장됨 │
└──────────────────────────────────────────────────────────────┘
```

### 좌측 메뉴 (모두 실제로 전환됩니다)

| 그룹 | 탭 | 화면 |
|---|---|---|
| 상품 | 내 상품 | 등록 상품 0건부터 시작 · 판매 토글 · 매출 요약 |
| | **AI 상황 스튜디오** | 아래 7단계 마법사 (기본 화면) |
| | 상품조합생성기 | 콘셉트 2~3개를 묶어 코스 상품 만들기 |
| | 사연 비교 검수 | 받은 사연 0건 · 직접 붙여넣어 확인, 통과/수정 요청 |
| 판매 | 주문 관리 | 실제 주문만 표시(현재 0건) · 상태 필터 · 상세 |
| | 정산 관리 `준비 중` | 예상 정산 0원·지급 예정일 안내·내역 빈 상태 |
| 마케팅 | 페이스북 광고 | 소재·예산·기간 → 예상 도달/클릭 |
| | 마케팅·Meta 설정 | 픽셀·페이지·전환 이벤트·자동 마케팅 |
| 계정 | 계정·AI 설정 | 계정·사용량·기본 표현방식/말투·알림 |

### AI 상황 스튜디오 7단계

| 단계 | 내용 | 파일 |
|---|---|---|
| 7일 자동 편성 | 요일·계절에 맞춰 7일치 상황을 자동 배치 · 7일치 카드 35장 + 기획서를 ZIP 하나로 | `src/app/lib/schedule.ts`, `components/WeekPlanner.tsx` |
| 01 상황 | 11개 묶음 · **상황 66종** · 검색 · 자유 입력("지금 어떤 상황인지") → 가까운 상황 3개 추천 · 상황 질문(말투만 조정) | `src/app/data/situations.ts`, `components/SituationPicker.tsx` |
| 02 자동 생성 | 후킹 제목 3안 · 6컷 대본(훅→공감→풀이 3컷→CTA) · 자막 · 카드 5장(1080×1350) · 게시 문구·해시태그 · **발행 전 자동 검수** | `src/app/lib/situationEngine.ts`, `components/KitPanel.tsx`, `render/cards.ts` |
| 03 이름 | 닉네임 자동 제안(상황명+보살/도령) · 중복 확인·확정 | `src/app/tabs/Studio.tsx` |
| 04 성별·스타일 | 성별/연령대/표현 방식 + 스타일 갤러리 8종 + 직접 요청 + `AI 인물 사진 생성` | `src/app/data/styles.ts` |
| 05 PERSONAL COLOR | 팔레트 8종(PANTONE) · 미리보기·카드에 즉시 반영 | 〃 |
| 06 인물 표정 | 정면·기본 + 표정 4종 진행률 → 선택·확정 | 〃 |
| 07 말투·목소리 | 말투 4종 · 대본 6줄 · 목소리(Google Chirp 3 HD / 브라우저) · 첫 컷 미리듣기 | `src/app/lib/tts.ts` |

### 오른쪽 「내 영상 미리보기 / 세로 9:16」

- 고른 콘셉트·이름·성별·연령·스타일·팔레트가 바로 반영됩니다. 인물 생성 전에는 납작한 인물 그림, 생성 후에는 생성된 사진이 서고 화살표로 5컷을 넘겨 봅니다.
- `자막 넣기 보기` — 자막 켜기/스타일 4종(기본·박스·큰 글씨·명조)/줄 고르기/문구 수정. 수정한 대본은 저장됩니다.
- `릴스 만들기` — 목소리 3가지: **AI 목소리(Google Chirp 3 HD)** · 브라우저 음성 · 무음.
  - AI 목소리는 줄마다 합성해 **실측 길이**로 컷·자막 타이밍을 다시 잡고, AAC로 인코딩해 MP4에 담습니다(WebCodecs `AudioEncoder` + `mp4-muxer`). 키가 없거나 브라우저가 AAC를 못 하면 **무음 MP4**로 내려가고 그 사실을 화면에 표시합니다.
  - 목소리 기본값: 음성·속도·키는 `계정·AI 설정`에서 바꿉니다. 키는 localStorage에만 저장합니다.
- 카드 5장은 `카드 5장 PNG 저장`으로 1080×1350 PNG로 내려받습니다(표지·CTA는 먹청, 본문은 한지, 금빛 테 45° 회전).

### 파일

| 경로 | 역할 |
|---|---|
| `src/app/App.tsx` | 앱 골격 — 상단 바 · 좌측 메뉴 · 탭 전환 · 요약 패널 · 상태 바 |
| `src/app/store.tsx` | 프로젝트 상태(콘셉트·이름·성별·스타일·팔레트·대본) + localStorage 저장 |
| `src/app/tabs/Studio.tsx` | 6단계 마법사 |
| `src/app/tabs/*.tsx` | 나머지 8개 탭 |
| `src/app/components/PreviewPanel.tsx` | 9:16 미리보기 |
| `src/app/components/modals.tsx` | 자막 · 릴스 · 대본 · 이미지 크게 보기 |
| `src/app/components/PersonFigure.tsx` | 생성 전 인물 그림(SVG) |
| `src/app/data/situations.ts` | 상황 66종 · 상황 질문(묶음별 2문항) |
| `src/app/data/concepts.ts` | 예전 콘셉트 50종(다른 탭에서 사용) |
| `src/app/data/styles.ts` | 스타일/팔레트/말투/자막 |
| `src/app/lib/situationEngine.ts` | 상황 → 제목·6컷·자막·카드·게시 문구 조합 + 검수 + 자유 입력 매칭 |
| `src/app/lib/schedule.ts` | 7일 자동 편성 (요일·계절 가중) |
| `src/app/lib/tts.ts` | Google Chirp 3 HD 합성 · 오디오 트랙 · AAC 가능 여부 확인 |
| `src/app/lib/zip.ts` | 무압축 ZIP(카드 묶음 + 기획서) |
| `src/app/render/cards.ts` | 카드 5장 캔버스 렌더러 (1080×1350) |
| `src/app/app.css` | 화면 스타일 (영상 속 앱 톤: 크림 배경 `#F7F6F1` · 먹색 글자 · 세이지 강조) |
| `public/app/people/*.jpg` | 인물 사진 12컷(생성 결과 5 · 보관함 7) |

- 글꼴은 `public/fonts/PretendardVariable.woff2` · `NanumMyeongjo-*.woff2`를 FontFace로 등록합니다(배포 base 경로 대응).
- 자산 경로는 `src/lib/base.ts`의 `asset()`을 거쳐 GitHub Pages 서브패스에서도 찾습니다.

## `/studio.html` — 콘텐츠 스튜디오 (기존)

사주 5대 카테고리 **20주제**로 릴스·쇼츠(9:16), 인스타 카드뉴스 5장(4:5), 스레드·블로그 글을 뽑는 화면입니다. 맞춤 사주(만세력)와 자유 편집을 포함합니다. 소스는 `src/studio/`, 20주제 데이터는 `src/studio/lib/pack.generated.ts`.

## 개발

```bash
npm install
npm run dev                                     # http://127.0.0.1:5173/
npm run build                                   # tsc --noEmit && vite build
PAGES_BASE=/nayun-saju-app/ npm run build       # GitHub Pages 서브패스 빌드
bash scripts/deploy-pages.sh                    # gh-pages 브랜치로 배포
npm test                                        # vitest — 상황 엔진·편성·ZIP·렌더 스모크 + 스튜디오 로직
```
