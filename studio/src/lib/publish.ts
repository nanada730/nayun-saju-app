/**
 * publish.ts — 「자동 업로드 연동」의 설정 저장과 Worker 호출.
 * 토큰은 이 브라우저(localStorage)에만 저장되고, 업로드할 때 Worker(/api/publish/*)로만 전달됩니다.
 * Worker는 토큰을 저장하지 않고, 요청 한 번을 처리한 뒤 버립니다.
 */

export type PlatformKey = 'youtube' | 'instagram' | 'threads';

export interface YoutubeSettings {
  accessToken: string;
  privacy: 'public' | 'unlisted' | 'private';
  categoryId: string;
  madeForKids: boolean;
}

export interface InstagramSettings {
  accessToken: string;
  igUserId: string;
  shareToFeed: boolean;
  /** IG Graph API는 공개 URL만 받습니다 (Worker R2가 없을 때 직접 입력) */
  mediaUrl: string;
}

export interface ThreadsSettings {
  accessToken: string;
  threadsUserId: string;
  mediaUrl: string;
}

export interface PublishSettings {
  youtube: YoutubeSettings;
  instagram: InstagramSettings;
  threads: ThreadsSettings;
  lastTargets: PlatformKey[];
}

const KEY = 'haemuri.studio.v2.publish';

export const DEFAULT_PUBLISH: PublishSettings = {
  youtube: { accessToken: '', privacy: 'unlisted', categoryId: '22', madeForKids: false },
  instagram: { accessToken: '', igUserId: '', shareToFeed: true, mediaUrl: '' },
  threads: { accessToken: '', threadsUserId: '', mediaUrl: '' },
  lastTargets: ['youtube'],
};

export function loadPublishSettings(): PublishSettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_PUBLISH;
    const parsed = JSON.parse(raw) as Partial<PublishSettings>;
    return {
      youtube: { ...DEFAULT_PUBLISH.youtube, ...parsed.youtube },
      instagram: { ...DEFAULT_PUBLISH.instagram, ...parsed.instagram },
      threads: { ...DEFAULT_PUBLISH.threads, ...parsed.threads },
      lastTargets: Array.isArray(parsed.lastTargets) ? parsed.lastTargets : DEFAULT_PUBLISH.lastTargets,
    };
  } catch {
    return DEFAULT_PUBLISH;
  }
}

export function savePublishSettings(settings: PublishSettings): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}

export function isConnected(platform: PlatformKey, settings: PublishSettings): boolean {
  if (platform === 'youtube') return settings.youtube.accessToken.trim().length > 20;
  if (platform === 'instagram') {
    return settings.instagram.accessToken.trim().length > 20 && settings.instagram.igUserId.trim().length > 3;
  }
  return settings.threads.accessToken.trim().length > 20 && settings.threads.threadsUserId.trim().length > 3;
}

export interface PublishInput {
  title: string;
  description: string;
  tags: string[];
  caption: string;
  thread: string[];
  /** 브라우저에서 만든 영상 (YouTube는 직접 업로드 가능) */
  video?: Blob | null;
  videoName?: string;
  /** IG·Threads용 공개 URL (Worker R2 또는 사용자가 올린 링크) */
  mediaUrl?: string;
  /** 카드뉴스 이미지 공개 URL (캐러셀) */
  imageUrls?: string[];
}

export interface PublishResult {
  platform: PlatformKey;
  ok: boolean;
  id?: string;
  url?: string;
  message: string;
}

interface ApiError {
  error?: string;
  detail?: string;
  hint?: string;
}

async function readError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as ApiError;
    return data.hint || data.detail || data.error || `요청 실패 (${res.status})`;
  } catch {
    return `요청 실패 (${res.status})`;
  }
}

export async function publishYoutube(
  settings: YoutubeSettings,
  input: PublishInput,
): Promise<PublishResult> {
  if (!isConnected('youtube', { ...DEFAULT_PUBLISH, youtube: settings })) {
    return { platform: 'youtube', ok: false, message: 'YouTube 액세스 토큰이 없어요.' };
  }
  if (!input.video) {
    return { platform: 'youtube', ok: false, message: '올릴 영상이 없어요. 9:16 미리보기에서 [영상 렌더링]을 먼저 해 주세요.' };
  }
  const form = new FormData();
  form.append('accessToken', settings.accessToken.trim());
  form.append('privacyStatus', settings.privacy);
  form.append('categoryId', settings.categoryId || '22');
  form.append('madeForKids', String(settings.madeForKids));
  form.append('title', input.title.slice(0, 95));
  form.append('description', input.description);
  form.append('tags', input.tags.join(','));
  form.append('file', input.video, input.videoName || 'haemuri-reel.webm');
  try {
    const res = await fetch('/api/publish/youtube', { method: 'POST', body: form });
    if (!res.ok) return { platform: 'youtube', ok: false, message: await readError(res) };
    const data = (await res.json()) as { id?: string; url?: string };
    return {
      platform: 'youtube',
      ok: Boolean(data.id),
      id: data.id,
      url: data.url || (data.id ? `https://youtu.be/${data.id}` : undefined),
      message: data.id ? 'YouTube에 업로드했어요.' : '업로드 응답에 영상 ID가 없어요.',
    };
  } catch (error) {
    return { platform: 'youtube', ok: false, message: error instanceof Error ? error.message : 'YouTube 업로드 실패' };
  }
}

export async function publishInstagram(
  settings: InstagramSettings,
  input: PublishInput,
): Promise<PublishResult> {
  if (!isConnected('instagram', { ...DEFAULT_PUBLISH, instagram: settings })) {
    return { platform: 'instagram', ok: false, message: 'Instagram 토큰 또는 IG User ID가 없어요.' };
  }
  const mediaUrl = (input.mediaUrl || settings.mediaUrl).trim();
  const imageUrls = (input.imageUrls ?? []).filter(Boolean);
  const useCarousel = !mediaUrl && imageUrls.length > 0;
  if (!mediaUrl && !useCarousel) {
    return {
      platform: 'instagram',
      ok: false,
      message: 'Instagram은 공개 영상 URL이 필요해요. 업로드 패널의 [공개 미디어 URL]을 넣어 주세요.',
    };
  }
  try {
    const res = await fetch('/api/publish/instagram', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        accessToken: settings.accessToken.trim(),
        igUserId: settings.igUserId.trim(),
        caption: input.caption,
        mediaType: useCarousel ? 'CAROUSEL' : 'REELS',
        mediaUrl: useCarousel ? undefined : mediaUrl,
        imageUrls: useCarousel ? imageUrls : undefined,
        shareToFeed: settings.shareToFeed,
      }),
    });
    if (!res.ok) return { platform: 'instagram', ok: false, message: await readError(res) };
    const data = (await res.json()) as { id?: string; permalink?: string };
    return {
      platform: 'instagram',
      ok: Boolean(data.id),
      id: data.id,
      url: data.permalink,
      message: data.id ? 'Instagram에 게시했어요.' : '게시 응답에 ID가 없어요.',
    };
  } catch (error) {
    return { platform: 'instagram', ok: false, message: error instanceof Error ? error.message : 'Instagram 게시 실패' };
  }
}

export async function publishThreads(
  settings: ThreadsSettings,
  input: PublishInput,
): Promise<PublishResult> {
  if (!isConnected('threads', { ...DEFAULT_PUBLISH, threads: settings })) {
    return { platform: 'threads', ok: false, message: 'Threads 토큰 또는 User ID가 없어요.' };
  }
  try {
    const res = await fetch('/api/publish/threads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        accessToken: settings.accessToken.trim(),
        threadsUserId: settings.threadsUserId.trim(),
        chain: input.thread,
        mediaUrl: (input.mediaUrl || settings.mediaUrl).trim() || undefined,
      }),
    });
    if (!res.ok) return { platform: 'threads', ok: false, message: await readError(res) };
    const data = (await res.json()) as { ids?: string[]; permalink?: string };
    return {
      platform: 'threads',
      ok: Boolean(data.ids?.length),
      id: data.ids?.[0],
      url: data.permalink,
      message: data.ids?.length ? `Threads 체인 ${data.ids.length}개를 올렸어요.` : '게시 응답에 ID가 없어요.',
    };
  } catch (error) {
    return { platform: 'threads', ok: false, message: error instanceof Error ? error.message : 'Threads 게시 실패' };
  }
}

export async function fetchHealth(): Promise<{
  ok: boolean;
  tts: boolean;
  media: boolean;
  version: string;
} | null> {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) return null;
    return (await res.json()) as { ok: boolean; tts: boolean; media: boolean; version: string };
  } catch {
    return null;
  }
}

/** 선택한 채널에 순서대로 업로드하고 결과를 모읍니다. */
export async function publishSelected(
  targets: PlatformKey[],
  settings: PublishSettings,
  input: PublishInput,
): Promise<PublishResult[]> {
  const results: PublishResult[] = [];
  if (targets.includes('youtube')) results.push(await publishYoutube(settings.youtube, input));
  if (targets.includes('instagram')) results.push(await publishInstagram(settings.instagram, input));
  if (targets.includes('threads')) results.push(await publishThreads(settings.threads, input));
  return results;
}

export const PLATFORM_LABEL: Record<PlatformKey, string> = {
  youtube: 'YouTube 쇼츠',
  instagram: 'Instagram 릴스·피드',
  threads: 'Threads 체인',
};
