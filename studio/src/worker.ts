/**
 * worker.ts — haemuri-studio Worker.
 * 정적 자산(dist)은 Cloudflare가 그대로 서빙하고, /api/* 만 이 스크립트가 처리합니다.
 *
 *   GET  /api/health                 연결 상태 (TTS 키·R2·버전)
 *   POST /api/extract-reel           터진 영상 복제기 — 제목·설명·자막 추출
 *   POST /api/tts                    Google Cloud TTS Chirp3-HD 프록시
 *   POST /api/publish/youtube        YouTube Data API v3 업로드
 *   POST /api/publish/instagram      Instagram Graph API 릴스·캐러셀
 *   POST /api/publish/threads        Threads API 체인 게시
 *   POST /api/media                  R2가 연결돼 있을 때 공개 미디어 업로드
 *
 * 토큰은 저장하지 않습니다. 요청 안에서만 쓰고 응답과 함께 버립니다.
 */

interface Env {
  ASSETS?: { fetch: (request: Request) => Promise<Response> };
  GOOGLE_TTS_API_KEY?: string;
  MEDIA?: {
    put: (key: string, value: ArrayBuffer, options?: { httpMetadata?: { contentType?: string } }) => Promise<unknown>;
    get: (key: string) => Promise<{ body: ReadableStream; httpMetadata?: { contentType?: string } } | null>;
  };
  MEDIA_PUBLIC_BASE?: string;
  STUDIO_VERSION?: string;
}

const VERSION = '3.0.0';
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';
const GRAPH = 'https://graph.facebook.com/v21.0';
const THREADS = 'https://graph.threads.net/v1.0';

const CORS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...CORS },
  });
}

function fail(status: number, error: string, hint?: string, detail?: string): Response {
  return json({ error, hint, detail }, status);
}

async function readJson<T>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

/** Graph API 오류를 사람이 읽을 수 있는 문장으로 */
async function graphError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { error?: { message?: string; code?: number; type?: string } };
    return data.error?.message || `${res.status} ${res.statusText}`;
  } catch {
    return `${res.status} ${res.statusText}`;
  }
}

/* ───────────────────── 터진 영상 복제기 (메타 추출) ───────────────────── */

interface ExtractBody {
  url?: string;
}

function decodeEntities(value: string): string {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)));
}

/** 유튜브 자막(XML 또는 json3) → 문장 덩어리 */
async function fetchCaptions(baseUrl: string): Promise<string> {
  try {
    const res = await fetch(baseUrl, { headers: { 'User-Agent': UA } });
    if (!res.ok) return '';
    const raw = await res.text();
    if (!raw.trim()) return '';
    let chunks: string[] = [];
    if (raw.trim().startsWith('{')) {
      const data = JSON.parse(raw) as { events?: { segs?: { utf8?: string }[] }[] };
      chunks = (data.events ?? []).map((event) => (event.segs ?? []).map((seg) => seg.utf8 ?? '').join(''));
    } else {
      chunks = Array.from(raw.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g)).map((match) => decodeEntities(match[1].replace(/<[^>]+>/g, ' ')));
    }
    const lines: string[] = [];
    let sentence = '';
    for (const chunk of chunks) {
      const text = chunk.replace(/\s+/g, ' ').trim();
      if (!text || text === '\n') continue;
      sentence = sentence ? `${sentence} ${text}` : text;
      if (/[.!?…]$/.test(text) || sentence.length > 60) {
        lines.push(sentence.trim());
        sentence = '';
      }
    }
    if (sentence.trim()) lines.push(sentence.trim());
    return lines.slice(0, 40).join('\n');
  } catch {
    return '';
  }
}

async function extractYoutube(url: string): Promise<Response> {
  const id = url.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([\w-]{6,})/)?.[1] ?? '';
  if (!id) return fail(400, '유튜브 영상 ID를 찾지 못했어요.', 'youtube.com/watch?v=… 또는 /shorts/… 주소를 넣어 주세요.');
  const watchUrl = `https://www.youtube.com/watch?v=${id}`;

  let title = '';
  let author = '';
  let thumbnail = '';
  try {
    const oembed = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`, {
      headers: { 'User-Agent': UA },
    });
    if (oembed.ok) {
      const data = (await oembed.json()) as { title?: string; author_name?: string; thumbnail_url?: string };
      title = data.title ?? '';
      author = data.author_name ?? '';
      thumbnail = data.thumbnail_url ?? '';
    }
  } catch {
    /* oEmbed가 막혀도 아래 페이지 시도는 계속합니다. */
  }

  let description = '';
  let transcript = '';
  let transcriptSource: 'captions' | 'description' | 'none' = 'none';
  try {
    const page = await fetch(`${watchUrl}&hl=ko`, {
      headers: { 'User-Agent': UA, 'Accept-Language': 'ko-KR,ko;q=0.9,en;q=0.8' },
    });
    if (page.ok) {
      const html = await page.text();
      if (!title) title = decodeEntities(html.match(/<meta name="title" content="([^"]+)"/)?.[1] ?? '');
      const descRaw = html.match(/"shortDescription":"((?:[^"\\]|\\.)*)"/)?.[1];
      if (descRaw) {
        try {
          description = JSON.parse(`"${descRaw}"`) as string;
        } catch {
          description = descRaw.replace(/\\n/g, '\n');
        }
      }
      const captionsRaw = html.match(/"captionTracks":(\[[^\]]*\])/)?.[1];
      if (captionsRaw) {
        try {
          const tracks = JSON.parse(captionsRaw) as { baseUrl?: string; languageCode?: string; kind?: string }[];
          const track = tracks.find((t) => (t.languageCode ?? '').startsWith('ko')) ?? tracks[0];
          if (track?.baseUrl) {
            transcript = await fetchCaptions(track.baseUrl.replace(/\\u0026/g, '&'));
            if (transcript) transcriptSource = 'captions';
          }
        } catch {
          /* 자막 트랙이 깨졌으면 설명글로 */
        }
      }
    }
  } catch {
    /* 페이지가 막혀도 oEmbed 결과는 돌려줍니다. */
  }

  if (!transcript && description) transcriptSource = 'description';
  const usable = transcript || description;
  if (!title && !usable) {
    return json({
      ok: false,
      platform: 'youtube',
      title: '',
      author: '',
      description: '',
      transcript: '',
      transcriptSource: 'none',
      note: '유튜브가 이 요청을 막았어요. 영상 설명이나 대사를 아래에 직접 붙여넣어 주세요.',
    });
  }
  return json({
    ok: true,
    platform: 'youtube',
    title,
    author,
    description,
    transcript: transcript || description,
    transcriptSource,
    thumbnail,
    note:
      transcriptSource === 'captions'
        ? '유튜브 자막을 문장 단위로 뽑았어요.'
        : transcriptSource === 'description'
          ? '자막은 막혀서 영상 설명글로 대신했어요.'
          : '제목만 가져왔어요. 대사를 붙여넣어 주세요.',
  });
}

async function extractTiktok(url: string): Promise<Response> {
  let title = '';
  let author = '';
  let thumbnail = '';
  let ok = false;
  try {
    const res = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`, { headers: { 'User-Agent': UA } });
    if (res.ok) {
      const data = (await res.json()) as { title?: string; author_name?: string; thumbnail_url?: string };
      title = data.title ?? '';
      author = data.author_name ?? '';
      thumbnail = data.thumbnail_url ?? '';
      ok = Boolean(title);
    }
  } catch {
    /* 아래 안내로 */
  }
  if (!ok) {
    return json({
      ok: false,
      platform: 'tiktok',
      title: '',
      author: '',
      description: '',
      transcript: '',
      transcriptSource: 'none',
      note: '틱톡이 이 영상의 공개 정보를 막았어요. 대사를 아래에 직접 붙여넣으면 똑같이 분해해 드려요.',
    });
  }
  return json({
    ok: true,
    platform: 'tiktok',
    title,
    author,
    description: title,
    transcript: title,
    transcriptSource: 'description',
    thumbnail,
    note: '틱톡은 공개 설명글까지만 열려요. 영상 속 대사는 붙여넣기로 보태 주세요.',
  });
}

function extractInstagram(): Response {
  return json({
    ok: false,
    platform: 'instagram',
    title: '',
    author: '',
    description: '',
    transcript: '',
    transcriptSource: 'none',
    note: '인스타그램은 로그인 없이 영상 정보를 주지 않아요. 영상 속 대사를 아래에 붙여넣으면 후킹·본론·CTA로 똑같이 나눠 드립니다.',
  });
}

async function handleExtract(request: Request): Promise<Response> {
  const body = await readJson<ExtractBody>(request);
  const url = (body?.url ?? '').trim();
  if (!url) return fail(400, '복제할 영상 주소가 비어 있어요.');
  let host = '';
  try {
    host = new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return fail(400, '주소 형식이 아니에요.', 'https://로 시작하는 영상 주소를 넣어 주세요.');
  }
  if (/youtu\.be|youtube\.com|youtube-nocookie\.com/.test(host)) return extractYoutube(url);
  if (/tiktok\.com/.test(host)) return extractTiktok(url);
  if (/instagram\.com|instagr\.am/.test(host)) return extractInstagram();
  return fail(400, '지원하지 않는 주소예요.', '유튜브·인스타그램·틱톡 주소만 복제할 수 있어요.');
}

/* ─────────────────────────────── TTS ─────────────────────────────── */

async function handleTts(request: Request, env: Env): Promise<Response> {
  if (!env.GOOGLE_TTS_API_KEY) {
    return fail(
      501,
      'GOOGLE_TTS_API_KEY가 설정되지 않았어요.',
      'Cloudflare Worker 환경변수에 GOOGLE_TTS_API_KEY를 넣으면 Chirp3-HD 음성이 켜집니다. 지금은 브라우저 음성으로 재생됩니다.',
    );
  }
  const body = await readJson<{ text?: string; voice?: string; languageCode?: string }>(request);
  const text = (body?.text ?? '').trim();
  if (!text) return fail(400, '읽을 문장이 비어 있어요.');
  if (text.length > 1200) return fail(400, '한 번에 1,200자까지 읽을 수 있어요.');

  const voice = body?.voice || 'ko-KR-Chirp3-HD-Aoede';
  const res = await fetch(
    `https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(env.GOOGLE_TTS_API_KEY)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        input: { text },
        voice: { languageCode: body?.languageCode || 'ko-KR', name: voice },
        audioConfig: { audioEncoding: 'MP3', speakingRate: 1.0, pitch: 0 },
      }),
    },
  );
  if (!res.ok) {
    const detail = await res.text();
    return fail(502, 'Google TTS 응답 오류', '키의 TTS API 사용 설정과 할당량을 확인해 주세요.', detail.slice(0, 600));
  }
  const data = (await res.json()) as { audioContent?: string };
  if (!data.audioContent) return fail(502, 'TTS 응답에 오디오가 없어요.');
  const bytes = Uint8Array.from(atob(data.audioContent), (c) => c.charCodeAt(0));
  return new Response(bytes, {
    headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store', ...CORS },
  });
}

/* ─────────────────────────── YouTube ─────────────────────────── */

async function handleYoutube(request: Request): Promise<Response> {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(400, '업로드 데이터를 읽지 못했어요.');
  }
  const token = String(form.get('accessToken') ?? '').trim();
  const file = form.get('file');
  if (!token) return fail(401, 'YouTube 액세스 토큰이 없어요.', '자동 업로드 연동에서 OAuth 액세스 토큰을 저장해 주세요.');
  if (!(file instanceof File) || file.size === 0) return fail(400, '영상 파일이 비어 있어요.');
  if (file.size > 128 * 1024 * 1024) {
    return fail(413, '영상이 128MB를 넘어요.', '짧게 자르거나 WebM으로 다시 렌더링해 주세요.');
  }

  const metadata = {
    snippet: {
      title: String(form.get('title') ?? '해무리 사주').slice(0, 95),
      description: String(form.get('description') ?? '').slice(0, 4900),
      tags: String(form.get('tags') ?? '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 30),
      categoryId: String(form.get('categoryId') ?? '22'),
    },
    status: {
      privacyStatus: String(form.get('privacyStatus') ?? 'unlisted'),
      selfDeclaredMadeForKids: String(form.get('madeForKids') ?? 'false') === 'true',
    },
  };

  const upload = new FormData();
  upload.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  upload.append('video', file, file.name || 'haemuri-reel.webm');

  const res = await fetch(
    'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=multipart&part=snippet,status',
    { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: upload },
  );
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 800);
    return fail(
      res.status === 401 ? 401 : 502,
      'YouTube 업로드에 실패했어요.',
      '토큰 권한(youtube.upload)과 만료 시간을 확인해 주세요. 토큰은 1시간이면 만료됩니다.',
      detail,
    );
  }
  const data = (await res.json()) as { id?: string };
  return json({ ok: true, id: data.id, url: data.id ? `https://youtu.be/${data.id}` : undefined });
}

/* ─────────────────────────── Instagram ─────────────────────────── */

interface InstagramBody {
  accessToken?: string;
  igUserId?: string;
  caption?: string;
  mediaType?: 'REELS' | 'CAROUSEL';
  mediaUrl?: string;
  imageUrls?: string[];
  shareToFeed?: boolean;
}

async function igPost(path: string, params: Record<string, string>): Promise<Response> {
  const body = new URLSearchParams(params);
  return fetch(`${GRAPH}/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
}

async function handleInstagram(request: Request): Promise<Response> {
  const body = await readJson<InstagramBody>(request);
  const token = body?.accessToken?.trim();
  const igUserId = body?.igUserId?.trim();
  if (!token || !igUserId) return fail(401, 'Instagram 토큰 또는 IG User ID가 없어요.');
  const caption = (body?.caption ?? '').slice(0, 2200);

  let creationId = '';

  if (body?.mediaType === 'CAROUSEL') {
    const urls = (body.imageUrls ?? []).filter(Boolean).slice(0, 10);
    if (urls.length < 2) return fail(400, '캐러셀은 공개 이미지 URL이 2개 이상 필요해요.');
    const children: string[] = [];
    for (const url of urls) {
      const res = await igPost(`${igUserId}/media`, {
        image_url: url,
        is_carousel_item: 'true',
        access_token: token,
      });
      if (!res.ok) return fail(502, 'Instagram 캐러셀 이미지 등록 실패', await graphError(res));
      const data = (await res.json()) as { id?: string };
      if (data.id) children.push(data.id);
    }
    const parent = await igPost(`${igUserId}/media`, {
      media_type: 'CAROUSEL',
      children: children.join(','),
      caption,
      access_token: token,
    });
    if (!parent.ok) return fail(502, 'Instagram 캐러셀 컨테이너 생성 실패', await graphError(parent));
    creationId = ((await parent.json()) as { id?: string }).id ?? '';
  } else {
    if (!body?.mediaUrl) {
      return fail(
        400,
        'Instagram 릴스는 공개 영상 URL이 필요해요.',
        'Worker에 R2(MEDIA) 버킷을 연결하면 [공개 미디어 업로드]로 자동 처리됩니다. 지금은 공개 URL을 입력해 주세요.',
      );
    }
    const res = await igPost(`${igUserId}/media`, {
      media_type: 'REELS',
      video_url: body.mediaUrl,
      caption,
      share_to_feed: String(body.shareToFeed ?? true),
      access_token: token,
    });
    if (!res.ok) return fail(502, 'Instagram 릴스 컨테이너 생성 실패', await graphError(res));
    creationId = ((await res.json()) as { id?: string }).id ?? '';
  }

  if (!creationId) return fail(502, 'Instagram 컨테이너 ID를 받지 못했어요.');

  // 릴스는 트랜스코딩이 끝나야 게시됩니다 — 짧게 몇 번만 확인합니다.
  if (body?.mediaType !== 'CAROUSEL') {
    for (let i = 0; i < 4; i += 1) {
      const statusRes = await fetch(
        `${GRAPH}/${creationId}?fields=status_code&access_token=${encodeURIComponent(token)}`,
      );
      if (statusRes.ok) {
        const status = (await statusRes.json()) as { status_code?: string };
        if (status.status_code === 'FINISHED') break;
        if (status.status_code === 'ERROR') return fail(502, 'Instagram 영상 처리에 실패했어요.');
      }
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }
  }

  const publish = await igPost(`${igUserId}/media_publish`, {
    creation_id: creationId,
    access_token: token,
  });
  if (!publish.ok) return fail(502, 'Instagram 게시에 실패했어요.', await graphError(publish));
  const data = (await publish.json()) as { id?: string };
  let permalink: string | undefined;
  if (data.id) {
    const info = await fetch(`${GRAPH}/${data.id}?fields=permalink&access_token=${encodeURIComponent(token)}`);
    if (info.ok) permalink = ((await info.json()) as { permalink?: string }).permalink;
  }
  return json({ ok: true, id: data.id, permalink });
}

/* ─────────────────────────── Threads ─────────────────────────── */

interface ThreadsBody {
  accessToken?: string;
  threadsUserId?: string;
  chain?: string[];
  mediaUrl?: string;
}

async function handleThreads(request: Request): Promise<Response> {
  const body = await readJson<ThreadsBody>(request);
  const token = body?.accessToken?.trim();
  const userId = body?.threadsUserId?.trim();
  if (!token || !userId) return fail(401, 'Threads 토큰 또는 User ID가 없어요.');

  const chain = (body?.chain ?? []).map((t) => t.trim()).filter(Boolean).slice(0, 10);
  const fallback = body?.mediaUrl ? [body.mediaUrl] : [];
  const texts = chain.length > 0 ? chain : fallback;
  if (texts.length === 0) return fail(400, '올릴 글이 비어 있어요.');

  const ids: string[] = [];
  let replyTo: string | undefined;

  for (const text of texts) {
    const params: Record<string, string> = {
      media_type: body?.mediaUrl && texts.length === 1 ? 'IMAGE' : 'TEXT',
      text: text.slice(0, 500),
      access_token: token,
    };
    if (body?.mediaUrl && texts.length === 1) params.image_url = body.mediaUrl;
    if (replyTo) params.reply_to_id = replyTo;

    const create = await fetch(`${THREADS}/${userId}/threads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(params),
    });
    if (!create.ok) return fail(502, 'Threads 글 생성에 실패했어요.', await graphError(create));
    const created = (await create.json()) as { id?: string };
    if (!created.id) return fail(502, 'Threads 컨테이너 ID를 받지 못했어요.');

    const publish = await fetch(`${THREADS}/${userId}/threads_publish`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ creation_id: created.id, access_token: token }),
    });
    if (!publish.ok) return fail(502, 'Threads 게시에 실패했어요.', await graphError(publish));
    const published = (await publish.json()) as { id?: string };
    const id = published.id ?? created.id;
    ids.push(id);
    replyTo = id;
  }

  return json({ ok: true, ids });
}

/* ─────────────────────────── R2 media ─────────────────────────── */

async function handleMedia(request: Request, env: Env): Promise<Response> {
  if (!env.MEDIA) {
    return fail(
      501,
      'R2 저장소가 연결되지 않았어요.',
      'wrangler.jsonc에 MEDIA(R2) 바인딩과 MEDIA_PUBLIC_BASE를 넣으면 영상 공개 URL을 자동으로 만듭니다. 지금은 공개 URL을 직접 입력해 주세요.',
    );
  }
  const form = await request.formData();
  const file = form.get('file');
  if (!(file instanceof File) || file.size === 0) return fail(400, '파일이 비어 있어요.');
  const key = `${Date.now().toString(36)}-${(file.name || 'media').replace(/[^\w.-]+/g, '-')}`;
  await env.MEDIA.put(key, await file.arrayBuffer(), {
    httpMetadata: { contentType: file.type || 'application/octet-stream' },
  });
  const base = env.MEDIA_PUBLIC_BASE || '';
  return json({ ok: true, key, url: base ? `${base.replace(/\/$/, '')}/${key}` : undefined });
}

/* ─────────────────────────── router ─────────────────────────── */

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) {
      if (env.ASSETS) return env.ASSETS.fetch(request);
      return new Response('Not found', { status: 404 });
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS });
    }

    try {
      switch (url.pathname) {
        case '/api/health':
          return json({
            ok: true,
            tts: Boolean(env.GOOGLE_TTS_API_KEY),
            media: Boolean(env.MEDIA),
            version: env.STUDIO_VERSION || VERSION,
          });
        case '/api/extract-reel':
          if (request.method !== 'POST') return fail(405, 'POST만 지원해요.');
          return handleExtract(request);
        case '/api/tts':
          if (request.method !== 'POST') return fail(405, 'POST만 지원해요.');
          return handleTts(request, env);
        case '/api/publish/youtube':
          if (request.method !== 'POST') return fail(405, 'POST만 지원해요.');
          return handleYoutube(request);
        case '/api/publish/instagram':
          if (request.method !== 'POST') return fail(405, 'POST만 지원해요.');
          return handleInstagram(request);
        case '/api/publish/threads':
          if (request.method !== 'POST') return fail(405, 'POST만 지원해요.');
          return handleThreads(request);
        case '/api/media':
          if (request.method !== 'POST') return fail(405, 'POST만 지원해요.');
          return handleMedia(request, env);
        default:
          return fail(404, '없는 API 주소예요.');
      }
    } catch (error) {
      return fail(500, '서버 처리 중 오류가 났어요.', undefined, error instanceof Error ? error.message : String(error));
    }
  },
};
