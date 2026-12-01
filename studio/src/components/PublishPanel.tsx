/**
 * PublishPanel.tsx — 「자동 업로드 연동」
 * YouTube Data API v3 · Instagram Graph API · Threads API 설정을 저장하고,
 * 선택한 채널에 한 번에 올립니다. 연결 전에는 필요한 권한을 3줄로 안내하고 ZIP/복사 대안을 보여 줍니다.
 */
import { useEffect, useState } from 'react';
import type { StudioPackage } from '../lib/package';
import {
  PLATFORM_LABEL,
  fetchHealth,
  isConnected,
  publishSelected,
  type PlatformKey,
  type PublishResult,
  type PublishSettings,
} from '../lib/publish';
import type { RenderedVideo } from './VideoStage';
import { Field } from './ui';

const GUIDES: Record<PlatformKey, string[]> = {
  youtube: [
    'Google Cloud Console에서 YouTube Data API v3를 사용 설정하세요.',
    'OAuth 동의 범위에 youtube.upload를 넣고 액세스 토큰을 발급하세요.',
    '토큰은 1시간이면 만료됩니다 — 업로드 직전에 새로 받아 붙여넣으세요.',
  ],
  instagram: [
    'Instagram 프로페셔널 계정 + Facebook 페이지를 연결하세요.',
    'Meta 앱에서 instagram_content_publish 권한을 승인받으세요.',
    'IG User ID와 액세스 토큰을 넣으면 릴스·캐러셀을 게시합니다 (공개 영상 URL 필요).',
  ],
  threads: [
    'Meta 앱에서 Threads API(threads_content_publish) 권한을 승인받으세요.',
    'Threads User ID와 액세스 토큰을 넣으세요.',
    '체인 글은 순서대로 답글 연결되어 게시됩니다.',
  ],
};

export function PublishPanel({
  settings,
  onChange,
  pkg,
  video,
  onDownloadZip,
  onCopyThread,
  onCopyYoutube,
  onNotice,
  onGoConcept,
}: {
  settings: PublishSettings;
  onChange: (next: PublishSettings) => void;
  pkg: StudioPackage | null;
  video: RenderedVideo | null;
  onDownloadZip: () => void;
  onCopyThread: () => void;
  onCopyYoutube: () => void;
  onNotice: (message: string, tone?: 'ok' | 'warn') => void;
  onGoConcept: () => void;
}) {
  const [health, setHealth] = useState<{ tts: boolean; media: boolean; version: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<PublishResult[]>([]);
  const [targets, setTargets] = useState<PlatformKey[]>(settings.lastTargets.length ? settings.lastTargets : ['youtube']);

  useEffect(() => {
    void fetchHealth().then((h) => {
      if (h) setHealth({ tts: h.tts, media: h.media, version: h.version });
    });
  }, []);

  const connected = (['youtube', 'instagram', 'threads'] as PlatformKey[]).filter((p) => isConnected(p, settings));

  const update = (patch: Partial<PublishSettings>) => onChange({ ...settings, ...patch });

  const toggleTarget = (key: PlatformKey) => {
    const next = targets.includes(key) ? targets.filter((t) => t !== key) : [...targets, key];
    setTargets(next);
    update({ lastTargets: next });
  };

  const doPublish = async () => {
    if (!pkg) {
      onNotice('먼저 딸각 패키지를 만들어 주세요.', 'warn');
      return;
    }
    if (targets.length === 0) {
      onNotice('올릴 채널을 하나 이상 선택해 주세요.', 'warn');
      return;
    }
    const ready = targets.filter((t) => isConnected(t, settings));
    if (ready.length === 0) {
      onNotice('선택한 채널 중 연결된 곳이 없어요. 아래 안내대로 토큰을 넣어 주세요.', 'warn');
      return;
    }
    setBusy(true);
    setResults([]);
    try {
      const out = await publishSelected(ready, settings, {
        title: pkg.youtube.title,
        description: pkg.youtube.description,
        tags: pkg.youtube.tags,
        caption: pkg.caption,
        thread: pkg.thread,
        video: video?.blob ?? null,
        videoName: video?.name,
        mediaUrl: settings.instagram.mediaUrl || settings.threads.mediaUrl,
      });
      setResults(out);
      const okCount = out.filter((r) => r.ok).length;
      onNotice(
        okCount > 0 ? `${okCount}개 채널에 올렸어요.` : '업로드하지 못했어요. 결과의 안내를 확인해 주세요.',
        okCount > 0 ? 'ok' : 'warn',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="publish">
      <div className="publish__head">
        <div>
          <h2>자동 업로드 연동</h2>
          <p>
            만든 패키지를 유튜브 쇼츠·인스타 릴스/피드·스레드에 한 번에 올립니다. 토큰은 이 브라우저에만
            저장되고, 업로드 요청 한 번에만 쓰입니다.
          </p>
        </div>
        <div className="publish__status">
          <span className={`dot${connected.length > 0 ? ' is-on' : ''}`} />
          {connected.length > 0 ? `${connected.length}개 채널 연결됨` : '연결된 채널 없음'}
          {health ? <em>Worker v{health.version} · TTS {health.tts ? '켜짐' : '꺼짐'} · R2 {health.media ? '연결' : '없음'}</em> : null}
        </div>
      </div>

      <div className="publish__grid">
        <section className={`platform${isConnected('youtube', settings) ? ' is-on' : ''}`}>
          <header>
            <span className="platform__mark platform__mark--yt">▶</span>
            <div>
              <h3>YouTube 쇼츠</h3>
              <span>Data API v3 · videos.insert</span>
            </div>
            <span className="platform__state">{isConnected('youtube', settings) ? '연결됨' : '미연결'}</span>
          </header>
          <Field label="OAuth 액세스 토큰" hint="youtube.upload 권한">
            <input
              className="input input--mono"
              type="password"
              value={settings.youtube.accessToken}
              placeholder="ya29...."
              onChange={(event) => update({ youtube: { ...settings.youtube, accessToken: event.target.value } })}
            />
          </Field>
          <div className="inlineRow">
            <label className="selectWrap">
              <span className="selectWrap__label">공개 범위</span>
              <select
                className="input input--select"
                value={settings.youtube.privacy}
                onChange={(event) =>
                  update({ youtube: { ...settings.youtube, privacy: event.target.value as 'public' | 'unlisted' | 'private' } })
                }
              >
                <option value="public">공개</option>
                <option value="unlisted">일부 공개</option>
                <option value="private">비공개</option>
              </select>
            </label>
            <label className="selectWrap">
              <span className="selectWrap__label">카테고리</span>
              <select
                className="input input--select"
                value={settings.youtube.categoryId}
                onChange={(event) => update({ youtube: { ...settings.youtube, categoryId: event.target.value } })}
              >
                <option value="22">People &amp; Blogs</option>
                <option value="24">Entertainment</option>
                <option value="27">Education</option>
              </select>
            </label>
          </div>
          <ul className="guide">
            {GUIDES.youtube.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>

        <section className={`platform${isConnected('instagram', settings) ? ' is-on' : ''}`}>
          <header>
            <span className="platform__mark platform__mark--ig">◎</span>
            <div>
              <h3>Instagram 릴스·피드</h3>
              <span>Graph API v21 · media_publish</span>
            </div>
            <span className="platform__state">{isConnected('instagram', settings) ? '연결됨' : '미연결'}</span>
          </header>
          <Field label="액세스 토큰">
            <input
              className="input input--mono"
              type="password"
              value={settings.instagram.accessToken}
              placeholder="EAA..."
              onChange={(event) => update({ instagram: { ...settings.instagram, accessToken: event.target.value } })}
            />
          </Field>
          <div className="inlineRow">
            <Field label="IG User ID">
              <input
                className="input input--mono"
                value={settings.instagram.igUserId}
                placeholder="178414..."
                onChange={(event) => update({ instagram: { ...settings.instagram, igUserId: event.target.value } })}
              />
            </Field>
            <label className="check">
              <input
                type="checkbox"
                checked={settings.instagram.shareToFeed}
                onChange={(event) => update({ instagram: { ...settings.instagram, shareToFeed: event.target.checked } })}
              />
              피드에도 공유
            </label>
          </div>
          <Field label="공개 미디어 URL" hint="릴스는 공개 URL만 받습니다">
            <input
              className="input input--mono"
              value={settings.instagram.mediaUrl}
              placeholder="https://.../reel.mp4"
              onChange={(event) => update({ instagram: { ...settings.instagram, mediaUrl: event.target.value } })}
            />
          </Field>
          <ul className="guide">
            {GUIDES.instagram.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>

        <section className={`platform${isConnected('threads', settings) ? ' is-on' : ''}`}>
          <header>
            <span className="platform__mark platform__mark--th">@</span>
            <div>
              <h3>Threads 체인</h3>
              <span>Threads API · threads_publish</span>
            </div>
            <span className="platform__state">{isConnected('threads', settings) ? '연결됨' : '미연결'}</span>
          </header>
          <Field label="액세스 토큰">
            <input
              className="input input--mono"
              type="password"
              value={settings.threads.accessToken}
              placeholder="THAA..."
              onChange={(event) => update({ threads: { ...settings.threads, accessToken: event.target.value } })}
            />
          </Field>
          <div className="inlineRow">
            <Field label="Threads User ID">
              <input
                className="input input--mono"
                value={settings.threads.threadsUserId}
                placeholder="1234567890"
                onChange={(event) => update({ threads: { ...settings.threads, threadsUserId: event.target.value } })}
              />
            </Field>
            <Field label="이미지 URL (선택)">
              <input
                className="input input--mono"
                value={settings.threads.mediaUrl}
                placeholder="https://..."
                onChange={(event) => update({ threads: { ...settings.threads, mediaUrl: event.target.value } })}
              />
            </Field>
          </div>
          <ul className="guide">
            {GUIDES.threads.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
      </div>

      <section className="publishBox">
        <div className="publishBox__head">
          <h3>선택 채널 동시 업로드</h3>
          <span>{pkg ? `‘${pkg.title}’ 패키지` : '패키지 없음'}</span>
        </div>

        <div className="publishBox__targets">
          {(['youtube', 'instagram', 'threads'] as PlatformKey[]).map((key) => (
            <label key={key} className={`target${targets.includes(key) ? ' is-on' : ''}`}>
              <input type="checkbox" checked={targets.includes(key)} onChange={() => toggleTarget(key)} />
              <strong>{PLATFORM_LABEL[key]}</strong>
              <span className={`target__state${isConnected(key, settings) ? ' is-on' : ''}`}>
                {isConnected(key, settings) ? '연결됨' : '미연결'}
              </span>
            </label>
          ))}
        </div>

        <div className="publishBox__note">
          {video ? (
            <span className="pill pill--gold">방금 렌더링한 영상 포함</span>
          ) : (
            <span className="pill">영상은 오른쪽 미리보기에서 [영상 렌더링] 후 사용돼요</span>
          )}
          {pkg ? <span className="pill">스레드 {pkg.thread.length}개 · 카드 {pkg.cards.length}장</span> : null}
        </div>

        <div className="inlineRow">
          <button type="button" className="btn btn--ink" onClick={doPublish} disabled={busy || !pkg}>
            {busy ? '올리는 중…' : '선택 채널 동시 업로드'}
          </button>
          <button type="button" className="btn btn--ghost" onClick={onDownloadZip} disabled={!pkg}>
            ZIP으로 대신 받기
          </button>
          <button type="button" className="btn btn--ghost" onClick={onCopyThread} disabled={!pkg}>
            스레드 복사
          </button>
          <button type="button" className="btn btn--ghost" onClick={onCopyYoutube} disabled={!pkg}>
            유튜브 메타 복사
          </button>
        </div>

        {!pkg ? (
          <p className="hint">
            아직 패키지가 없어요. <button type="button" className="linkBtn" onClick={onGoConcept}>딸각! 원클릭 스튜디오</button>에서
            먼저 만들어 주세요.
          </p>
        ) : null}

        {results.length > 0 ? (
          <ul className="results">
            {results.map((r) => (
              <li key={r.platform} className={r.ok ? 'is-ok' : 'is-fail'}>
                <strong>{PLATFORM_LABEL[r.platform]}</strong>
                <span>{r.message}</span>
                {r.url ? (
                  <a href={r.url} target="_blank" rel="noreferrer">
                    게시물 열기 ↗
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section className="publishFallback">
        <h3>연결 전에도 지금 바로 올릴 수 있어요</h3>
        <ol>
          <li>카드뉴스 5장과 글 3종을 ZIP으로 받아 인스타·스레드 앱에 붙여넣기</li>
          <li>9:16 영상을 저장해 릴스·쇼츠에 업로드 (자막·배경음 포함)</li>
          <li>유튜브 메타와 스레드 체인은 [복사] 버튼으로 그대로 붙여넣기</li>
        </ol>
      </section>
    </div>
  );
}
