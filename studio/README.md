# 🎬 해무리 AI 사주 자동화 스튜디오 (haemuri-studio)

사주 콘텐츠를 **한 번의 클릭(딸각!)** 으로 만드는 웹 스튜디오.
고민과 캐릭터만 정하면 **9:16 릴스 영상 · 카드뉴스 5장 · 스레드 체인 · 유튜브 제목/설명/태그**가 함께 나옵니다.

- 라이브: **https://haemuri-studio.nanada730.workers.dev**
- 배포: Cloudflare Workers (정적 자산 + `/api/*` Worker)
- 내부 제작 툴 · `noindex, nofollow`

## 메뉴 5개

| 메뉴 | 내용 |
|---|---|
| ⚡ 딸각! 원클릭 스튜디오 | 지금 인물 또는 검증 사례로 패키지 한 번에 생성 |
| ✦ AI 컨셉 만들기 | 01 고민 → 02 이름 → 03 비디오 스타일·세부 조정 → 04 인물 이미지·장면 → 05 말투·TTS → 06 딸각 패키지 |
| ◈ 바이럴 사례 뱅크 | 5개 공식 × 17개 사례. 대본(초 단위)·카드 5장·스레드·유튜브 메타 완비 |
| ❑ 인물 보관함 | 저장·불러오기·복제·삭제 (이 기기 localStorage) |
| ↗ 자동 업로드 연동 | YouTube Data API v3 · Instagram Graph API · Threads API |

## 만들어지는 것

- **9:16 영상 (1080×1920)**: Canvas 애니메이션 + 자막 전환 + 합성 배경음 + 자막 싱크 톤.
  `MediaRecorder`로 MP4(가능한 브라우저) 또는 WebM 저장. Chirp3-HD 키가 있으면 실제 나레이션이 영상에 들어갑니다.
- **카드뉴스 5장 (1080×1350 PNG)**: 표지 → 공감 → 근거 → 해석 → CTA. 개별 저장 또는 ZIP.
- **스레드 체인**: 1/N 형식, 원클릭 복사.
- **유튜브 메타**: 제목·설명·태그, 원클릭 복사.
- **전체 ZIP**: 카드 5장 + 글 3종 + (렌더링한) 영상.

## TTS 3단 폴백

1. **Google Cloud TTS Chirp3-HD** — Worker의 `GOOGLE_TTS_API_KEY`가 있으면 `/api/tts` 프록시 사용
2. **브라우저 Web Speech API** — 키가 없을 때 한국어 음성으로 미리듣기
3. **오디오 합성 폴백** — 음성을 낼 수 없는 환경에서도 자막 시각에 맞춘 오음계 톤을 생성

## Worker API

| 엔드포인트 | 역할 |
|---|---|
| `GET /api/health` | TTS 키·R2 연결·버전 확인 |
| `POST /api/tts` | Chirp3-HD 음성 합성 (서버 키 필요) |
| `POST /api/publish/youtube` | YouTube videos.insert (multipart) |
| `POST /api/publish/instagram` | IG 릴스·캐러셀 컨테이너 → media_publish |
| `POST /api/publish/threads` | Threads 체인 순차 게시 |
| `POST /api/media` | R2가 연결돼 있을 때 공개 미디어 업로드 |

연동 토큰은 브라우저(localStorage)에만 저장되고, 요청 한 번에만 쓰입니다.

## 검증

```bash
npx tsc --noEmit
npm test        # 33 tests
npm run build
npm run deploy  # wrangler deploy
```
