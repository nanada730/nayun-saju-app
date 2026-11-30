# 앱에 함께 넣는 글꼴과 라이선스

앱이 기기마다 같은 모양으로 보이도록 글꼴 파일을 앱 안에 넣었습니다. 모두 SIL Open Font License 1.1로,
앱과 함께 재배포할 수 있습니다.

| 파일 | 글꼴 | 쓰임 | 라이선스 |
|---|---|---|---|
| `PretendardVariable.woff2` | Pretendard (orioncactus) | 본문·UI | SIL OFL 1.1 |
| `NanumMyeongjo-Regular.woff2` | 나눔명조 Regular (네이버) | 제목·한지 톤 | SIL OFL 1.1 |
| `NanumMyeongjo-Bold.woff2` | 나눔명조 Bold (네이버) | 제목 강조 | SIL OFL 1.1 |
| `DalbitHanja-Serif.woff2` | Noto Serif KR (Google) — 앱에 쓰인 한자 65자만 잘라 냄 | 명식·신살의 한자 | SIL OFL 1.1 |

- 나눔명조·Pretendard에는 한자 글리프가 없어, 한자만 Noto Serif KR에서 65자로 잘라 22KB짜리 보조 글꼴로 넣었습니다
  (`unicode-range`로 한자 영역에만 적용).
- 글꼴은 `font-display: swap`으로 불러오므로, 늦게 도착해도 글자는 먼저 보입니다.
