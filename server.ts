import { GoogleGenAI } from '@google/genai';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs/promises';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

interface ArchiveDoc {
  identifier: string;
  title?: string;
  year?: number | string;
  date?: string;
  creator?: string | string[];
  description?: string | string[];
  downloads?: number;
  collection?: string | string[];
}

interface ArchiveFile {
  name: string;
  format?: string;
  length?: string;
  size?: string;
}

interface TVMazeEpisode {
  id: number;
  name: string;
  season: number;
  number: number;
  airdate?: string;
  runtime?: number;
  summary?: string;
}

function stripHtml(html?: string | null): string {
  if (!html) return '';
  return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

interface CommunityReview {
  id: string;
  author: string;
  rating: number;
  comment: string;
  createdAt: string;
}

interface VideoComment {
  id: string;
  author: string;
  rating: number;
  comment: string;
  createdAt: string;
  episodeLabel?: string;
}

interface ActivityVisitor {
  visitorId: string;
  label: string;
  deviceType: string;
  firstSeen: string;
  lastSeen: string;
  lastAction: string;
  lastTitle?: string;
  totalPlays: number;
}

interface ActivityEvent {
  id: string;
  visitorId: string;
  visitorLabel: string;
  action: string;
  targetTitle?: string;
  detail?: string;
  deviceType: string;
  createdAt: string;
}

interface TitlePlayStats {
  id: string;
  title: string;
  plays: number;
  lastPlayedAt: string;
}

interface ActivityStore {
  visitors: Record<string, ActivityVisitor>;
  recentEvents: ActivityEvent[];
  titlePlays: Record<string, TitlePlayStats>;
  totalVideoPlays: number;
  totalSearches: number;
  totalAiClips: number;
  totalGamesPlayed: number;
}

interface TwaConfig {
  packageName: string;
  sha256Cert: string;
  updatedAt: string;
}

interface WebsiteInquiry {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
}

interface CommunityVideo {
  id: string;
  title: string;
  creator: string;
  category: 'Cartoon' | 'TV Show' | 'Movie' | 'Short Video' | 'Music & Fun';
  year: string;
  description: string;
  mp4Url: string;
  embedUrl?: string;
  posterAccent: string;
  posterTone: string;
  sourceType: 'upload' | 'link';
  visitorId?: string;
  createdAt: string;
}

export interface CustomTriviaQuestion {
  prompt: string;
  options: string[];
  answerIdx: number;
}

export interface CustomGame {
  id: string;
  title: string;
  creator: string;
  mode: 'html' | 'trivia' | 'link';
  description: string;
  htmlCode?: string;
  gameUrl?: string;
  questions?: CustomTriviaQuestion[];
  posterAccent: string;
  posterTone: string;
  visitorId?: string;
  createdAt: string;
}

interface CommunityStore {
  appReviews: CommunityReview[];
  videoFeedback: Record<string, VideoComment[]>;
  communityVideos: CommunityVideo[];
  customGames: CustomGame[];
  activity: ActivityStore;
  twaConfig?: TwaConfig;
  inquiries: WebsiteInquiry[];
}

const DATA_DIR = path.resolve(__dirname, 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const COMMUNITY_FILE = path.join(DATA_DIR, 'community.json');
let communityWriteQueue: Promise<void> = Promise.resolve();

app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '7d' }));

function createEmptyActivity(): ActivityStore {
  return {
    visitors: {},
    recentEvents: [],
    titlePlays: {},
    totalVideoPlays: 0,
    totalSearches: 0,
    totalAiClips: 0,
    totalGamesPlayed: 0,
  };
}

async function readCommunityStore(): Promise<CommunityStore> {
  try {
    const raw = await fs.readFile(COMMUNITY_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<CommunityStore>;
    const rawActivity = parsed.activity;
    return {
      appReviews: Array.isArray(parsed.appReviews) ? parsed.appReviews : [],
      videoFeedback:
        parsed.videoFeedback && typeof parsed.videoFeedback === 'object'
          ? parsed.videoFeedback
          : {},
      communityVideos: Array.isArray(parsed.communityVideos) ? parsed.communityVideos : [],
      customGames: Array.isArray(parsed.customGames) ? parsed.customGames : [],
      activity:
        rawActivity && typeof rawActivity === 'object'
          ? {
              visitors:
                rawActivity.visitors && typeof rawActivity.visitors === 'object'
                  ? rawActivity.visitors
                  : {},
              recentEvents: Array.isArray(rawActivity.recentEvents)
                ? rawActivity.recentEvents
                : [],
              titlePlays:
                rawActivity.titlePlays && typeof rawActivity.titlePlays === 'object'
                  ? rawActivity.titlePlays
                  : {},
              totalVideoPlays: Number(rawActivity.totalVideoPlays) || 0,
              totalSearches: Number(rawActivity.totalSearches) || 0,
              totalAiClips: Number(rawActivity.totalAiClips) || 0,
              totalGamesPlayed: Number(rawActivity.totalGamesPlayed) || 0,
            }
          : createEmptyActivity(),
      twaConfig:
        parsed.twaConfig &&
        typeof parsed.twaConfig === 'object' &&
        typeof parsed.twaConfig.packageName === 'string' &&
        typeof parsed.twaConfig.sha256Cert === 'string'
          ? parsed.twaConfig
          : undefined,
      inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
    };
  } catch {
    return {
      appReviews: [],
      videoFeedback: {},
      communityVideos: [],
      customGames: [],
      activity: createEmptyActivity(),
      inquiries: [],
    };
  }
}

async function writeCommunityStore(store: CommunityStore): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tempPath = `${COMMUNITY_FILE}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(store, null, 2), 'utf8');
  await fs.rename(tempPath, COMMUNITY_FILE);
}

function recordActivityInStore(
  store: CommunityStore,
  input: {
    visitorId: string;
    displayName?: string;
    action: string;
    targetId?: string;
    targetTitle?: string;
    detail?: string;
    deviceType?: string;
  }
): void {
  const now = new Date().toISOString();
  const cleanVisitorId = input.visitorId.slice(0, 48);
  const existing = store.activity.visitors[cleanVisitorId];
  const shortTag = cleanVisitorId.replace(/^V-/, '').slice(0, 4) || 'USER';
  const label = input.displayName?.trim().slice(0, 40) || existing?.label || `Viewer #${shortTag}`;
  const deviceType = input.deviceType || existing?.deviceType || 'Desktop';

  const isPlay = input.action === 'play_video';
  store.activity.visitors[cleanVisitorId] = {
    visitorId: cleanVisitorId,
    label,
    deviceType,
    firstSeen: existing?.firstSeen ?? now,
    lastSeen: now,
    lastAction: input.action,
    lastTitle: input.targetTitle || existing?.lastTitle,
    totalPlays: (existing?.totalPlays ?? 0) + (isPlay ? 1 : 0),
  };

  if (isPlay) {
    store.activity.totalVideoPlays += 1;
    if (input.targetId && input.targetTitle) {
      const prevTitle = store.activity.titlePlays[input.targetId];
      store.activity.titlePlays[input.targetId] = {
        id: input.targetId,
        title: input.targetTitle.slice(0, 80),
        plays: (prevTitle?.plays ?? 0) + 1,
        lastPlayedAt: now,
      };
    }
  } else if (input.action === 'search_archive') {
    store.activity.totalSearches += 1;
  } else if (input.action === 'generate_ai_video') {
    store.activity.totalAiClips += 1;
  } else if (input.action === 'play_game') {
    store.activity.totalGamesPlayed += 1;
  }

  const event: ActivityEvent = {
    id: crypto.randomUUID(),
    visitorId: cleanVisitorId,
    visitorLabel: label,
    action: input.action,
    ...(input.targetTitle ? { targetTitle: input.targetTitle.slice(0, 80) } : {}),
    ...(input.detail ? { detail: input.detail.slice(0, 100) } : {}),
    deviceType,
    createdAt: now,
  };
  store.activity.recentEvents = [event, ...store.activity.recentEvents].slice(0, 100);
}

function summarizeRatings(items: Array<{ rating: number }>) {
  const breakdown: Record<1 | 2 | 3 | 4 | 5, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sum = 0;
  for (const item of items) {
    const r = Math.min(5, Math.max(1, Math.round(item.rating))) as 1 | 2 | 3 | 4 | 5;
    breakdown[r] += 1;
    sum += r;
  }
  const totalCount = items.length;
  const averageRating = totalCount > 0 ? Number((sum / totalCount).toFixed(1)) : 0;
  return { averageRating, totalCount, breakdown };
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/.well-known/assetlinks.json', async (_req, res) => {
  try {
    const store = await readCommunityStore();
    const packageName =
      process.env.PLAY_STORE_PACKAGE_NAME?.trim() || store.twaConfig?.packageName || '';
    const sha256Cert =
      process.env.PLAY_STORE_SHA256_CERT?.trim() || store.twaConfig?.sha256Cert || '';

    if (!packageName || !sha256Cert) {
      res.setHeader('Content-Type', 'application/json');
      res.json([]);
      return;
    }

    res.setHeader('Content-Type', 'application/json');
    res.json([
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: {
          namespace: 'android_app',
          package_name: packageName,
          sha256_cert_fingerprints: [sha256Cert],
        },
      },
    ]);
  } catch {
    res.status(500).json([]);
  }
});

app.get('/api/play-store/twa-config', async (_req, res) => {
  try {
    const store = await readCommunityStore();
    const packageName =
      process.env.PLAY_STORE_PACKAGE_NAME?.trim() || store.twaConfig?.packageName || '';
    const sha256Cert =
      process.env.PLAY_STORE_SHA256_CERT?.trim() || store.twaConfig?.sha256Cert || '';
    res.json({
      configured: Boolean(packageName && sha256Cert),
      packageName,
      sha256Cert,
      updatedAt: store.twaConfig?.updatedAt ?? null,
    });
  } catch {
    res.status(500).json({ error: 'Unable to load Play Store configuration.' });
  }
});

app.post('/api/play-store/twa-config', async (req, res) => {
  const packageName =
    typeof req.body?.packageName === 'string' ? req.body.packageName.trim() : '';
  const sha256Cert =
    typeof req.body?.sha256Cert === 'string' ? req.body.sha256Cert.trim().toUpperCase() : '';

  if (!/^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+)+$/.test(packageName)) {
    res.status(400).json({
      error: 'Enter a valid Android package ID (for example: com.myreel.app).',
    });
    return;
  }
  if (!/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(sha256Cert)) {
    res.status(400).json({
      error:
        'Enter a valid SHA-256 certificate fingerprint (32 hex byte pairs separated by colons).',
    });
    return;
  }

  try {
    const updated: TwaConfig = {
      packageName,
      sha256Cert,
      updatedAt: new Date().toISOString(),
    };
    communityWriteQueue = communityWriteQueue.then(async () => {
      const store = await readCommunityStore();
      store.twaConfig = updated;
      await writeCommunityStore(store);
    });
    await communityWriteQueue;
    res.status(201).json({
      configured: true,
      ...updated,
    });
  } catch {
    res.status(500).json({ error: 'Unable to save Digital Asset Links configuration.' });
  }
});

app.post('/api/website/inquiries', async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';

  if (!name || name.length > 60) {
    res.status(400).json({ error: 'Please enter your name (1–60 characters).' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (!message || message.length > 600) {
    res.status(400).json({ error: 'Please write a short message (1–600 characters).' });
    return;
  }

  try {
    const entry: WebsiteInquiry = {
      id: crypto.randomUUID(),
      name,
      email,
      message,
      createdAt: new Date().toISOString(),
    };
    communityWriteQueue = communityWriteQueue.then(async () => {
      const store = await readCommunityStore();
      store.inquiries = [entry, ...store.inquiries].slice(0, 200);
      await writeCommunityStore(store);
    });
    await communityWriteQueue;
    res.status(201).json({ ok: true, id: entry.id });
  } catch {
    res.status(500).json({ error: 'Unable to submit your inquiry.' });
  }
});

app.get('/api/community/app-reviews', async (_req, res) => {
  try {
    const store = await readCommunityStore();
    const sorted = [...store.appReviews].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    const summary = summarizeRatings(sorted);
    res.json({
      ...summary,
      reviews: sorted,
    });
  } catch {
    res.status(500).json({ error: 'Unable to load app reviews.' });
  }
});

app.post('/api/community/app-reviews', async (req, res) => {
  const author = typeof req.body?.author === 'string' ? req.body.author.trim() : '';
  const comment = typeof req.body?.comment === 'string' ? req.body.comment.trim() : '';
  const rawRating = Number(req.body?.rating);

  if (!author || author.length > 40) {
    res.status(400).json({ error: 'Please enter your name (1–40 characters).' });
    return;
  }
  if (!Number.isInteger(rawRating) || rawRating < 1 || rawRating > 5) {
    res.status(400).json({ error: 'Please select a star rating from 1 to 5.' });
    return;
  }
  if (!comment || comment.length > 500) {
    res.status(400).json({ error: 'Please write a review (1–500 characters).' });
    return;
  }

  try {
    const newReview: CommunityReview = {
      id: crypto.randomUUID(),
      author,
      rating: rawRating,
      comment,
      createdAt: new Date().toISOString(),
    };

    let responsePayload: {
      averageRating: number;
      totalCount: number;
      breakdown: Record<1 | 2 | 3 | 4 | 5, number>;
      reviews: CommunityReview[];
      review: CommunityReview;
    } | null = null;

    communityWriteQueue = communityWriteQueue.then(async () => {
      const store = await readCommunityStore();
      store.appReviews = [newReview, ...store.appReviews].slice(0, 200);
      recordActivityInStore(store, {
        visitorId:
          typeof req.body?.visitorId === 'string' && req.body.visitorId.trim()
            ? req.body.visitorId.trim()
            : `V-${author.slice(0, 8)}`,
        displayName: author,
        action: 'rate_app',
        targetTitle: 'MyReel',
        detail: `${rawRating}★ review`,
      });
      await writeCommunityStore(store);
      const summary = summarizeRatings(store.appReviews);
      responsePayload = {
        ...summary,
        reviews: store.appReviews,
        review: newReview,
      };
    });

    await communityWriteQueue;
    res.status(201).json(responsePayload);
  } catch {
    res.status(500).json({ error: 'Unable to save your review.' });
  }
});

app.get('/api/community/videos', async (_req, res) => {
  try {
    const store = await readCommunityStore();
    const stats: Record<
      string,
      { averageRating: number; ratingCount: number; commentCount: number }
    > = {};

    for (const [videoId, comments] of Object.entries(store.videoFeedback)) {
      if (!Array.isArray(comments) || comments.length === 0) continue;
      const summary = summarizeRatings(comments);
      stats[videoId] = {
        averageRating: summary.averageRating,
        ratingCount: summary.totalCount,
        commentCount: comments.length,
      };
    }

    res.json({ videos: stats });
  } catch {
    res.status(500).json({ error: 'Unable to load video ratings.' });
  }
});

app.get('/api/community/videos/:videoId', async (req, res) => {
  const videoId = req.params.videoId?.trim();
  if (!videoId || videoId.length > 120) {
    res.status(400).json({ error: 'Invalid video identifier.' });
    return;
  }

  try {
    const store = await readCommunityStore();
    const comments = [...(store.videoFeedback[videoId] ?? [])].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    const summary = summarizeRatings(comments);
    res.json({
      videoId,
      averageRating: summary.averageRating,
      ratingCount: summary.totalCount,
      comments,
    });
  } catch {
    res.status(500).json({ error: 'Unable to load video comments.' });
  }
});

app.post('/api/community/videos/:videoId', async (req, res) => {
  const videoId = req.params.videoId?.trim();
  const author = typeof req.body?.author === 'string' ? req.body.author.trim() : '';
  const comment = typeof req.body?.comment === 'string' ? req.body.comment.trim() : '';
  const episodeLabel =
    typeof req.body?.episodeLabel === 'string' ? req.body.episodeLabel.trim().slice(0, 60) : '';
  const rawRating = Number(req.body?.rating);

  if (!videoId || videoId.length > 120) {
    res.status(400).json({ error: 'Invalid video identifier.' });
    return;
  }
  if (!author || author.length > 40) {
    res.status(400).json({ error: 'Please enter your name (1–40 characters).' });
    return;
  }
  if (!Number.isInteger(rawRating) || rawRating < 1 || rawRating > 5) {
    res.status(400).json({ error: 'Please select a star rating from 1 to 5.' });
    return;
  }
  if (!comment || comment.length > 400) {
    res.status(400).json({ error: 'Please enter a comment (1–400 characters).' });
    return;
  }

  try {
    const entry: VideoComment = {
      id: crypto.randomUUID(),
      author,
      rating: rawRating,
      comment,
      createdAt: new Date().toISOString(),
      ...(episodeLabel ? { episodeLabel } : {}),
    };

    let responsePayload: {
      videoId: string;
      averageRating: number;
      ratingCount: number;
      comments: VideoComment[];
    } | null = null;

    communityWriteQueue = communityWriteQueue.then(async () => {
      const store = await readCommunityStore();
      const existing = Array.isArray(store.videoFeedback[videoId])
        ? store.videoFeedback[videoId]
        : [];
      const updated = [entry, ...existing].slice(0, 200);
      store.videoFeedback[videoId] = updated;
      recordActivityInStore(store, {
        visitorId:
          typeof req.body?.visitorId === 'string' && req.body.visitorId.trim()
            ? req.body.visitorId.trim()
            : `V-${author.slice(0, 8)}`,
        displayName: author,
        action: 'comment_video',
        targetId: videoId,
        targetTitle:
          typeof req.body?.videoTitle === 'string' && req.body.videoTitle.trim()
            ? req.body.videoTitle.trim()
            : videoId,
        detail: `${rawRating}★ comment`,
      });
      await writeCommunityStore(store);
      const summary = summarizeRatings(updated);
      responsePayload = {
        videoId,
        averageRating: summary.averageRating,
        ratingCount: summary.totalCount,
        comments: updated,
      };
    });

    await communityWriteQueue;
    res.status(201).json(responsePayload);
  } catch {
    res.status(500).json({ error: 'Unable to save video comment.' });
  }
});

const USER_VIDEO_PALETTES = [
  { accent: '#F2B705', tone: '#18181B' },
  { accent: '#38BDF8', tone: '#0F172A' },
  { accent: '#FB7185', tone: '#1F1219' },
  { accent: '#34D399', tone: '#0D211B' },
  { accent: '#F97316', tone: '#231710' },
];

function normalizeUserVideoUrl(rawUrl: string): {
  mp4Url: string;
  embedUrl?: string;
  sourceType: 'upload' | 'link';
} | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('/uploads/') && !trimmed.includes('..')) {
    return { mp4Url: trimmed, sourceType: 'upload' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (host === 'youtu.be' || host.endsWith('youtube.com')) {
    let videoId = '';
    if (host === 'youtu.be') {
      videoId = parsed.pathname.split('/').filter(Boolean)[0] ?? '';
    } else if (parsed.pathname.startsWith('/embed/')) {
      videoId = parsed.pathname.split('/')[2] ?? '';
    } else if (parsed.pathname.startsWith('/shorts/')) {
      videoId = parsed.pathname.split('/')[2] ?? '';
    } else {
      videoId = parsed.searchParams.get('v') ?? '';
    }
    if (/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      return {
        mp4Url: '',
        embedUrl: `https://www.youtube.com/embed/${videoId}`,
        sourceType: 'link',
      };
    }
  }

  if (host === 'vimeo.com' || host.endsWith('.vimeo.com')) {
    const id = parsed.pathname.split('/').filter(Boolean).pop() ?? '';
    if (/^\d{4,15}$/.test(id)) {
      return {
        mp4Url: '',
        embedUrl: `https://player.vimeo.com/video/${id}`,
        sourceType: 'link',
      };
    }
  }

  if (host === 'archive.org' && parsed.pathname.startsWith('/details/')) {
    const id = parsed.pathname.split('/')[2] ?? '';
    if (id) {
      return {
        mp4Url: '',
        embedUrl: `https://archive.org/embed/${encodeURIComponent(id)}`,
        sourceType: 'link',
      };
    }
  }

  return {
    mp4Url: parsed.toString(),
    sourceType: 'link',
  };
}

app.get('/api/user-videos', async (_req, res) => {
  try {
    const store = await readCommunityStore();
    const sorted = [...store.communityVideos].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    res.json({ videos: sorted });
  } catch {
    res.status(500).json({ error: 'Unable to load community videos.' });
  }
});

app.post(
  '/api/user-videos/upload',
  express.raw({
    type: ['video/mp4', 'video/webm', 'video/quicktime', 'video/ogg', 'application/octet-stream'],
    limit: '60mb',
  }),
  async (req, res) => {
    try {
      const buffer = req.body;
      if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
        res.status(400).json({ error: 'Please choose a valid video file (MP4, WebM, or MOV).' });
        return;
      }

      const rawName = typeof req.query.filename === 'string' ? req.query.filename : 'video.mp4';
      const rawExt = path.extname(rawName).toLowerCase();
      const allowedExt = new Set(['.mp4', '.webm', '.mov', '.m4v', '.ogv']);
      const ext = allowedExt.has(rawExt) ? rawExt : '.mp4';

      await fs.mkdir(UPLOADS_DIR, { recursive: true });
      const fileName = `${crypto.randomUUID()}${ext}`;
      const targetPath = path.join(UPLOADS_DIR, fileName);
      await fs.writeFile(targetPath, buffer);

      res.status(201).json({
        ok: true,
        videoUrl: `/uploads/${fileName}`,
        sizeBytes: buffer.length,
      });
    } catch {
      res.status(500).json({ error: 'Unable to save uploaded video file.' });
    }
  }
);

app.post('/api/user-videos', async (req, res) => {
  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  const creator = typeof req.body?.creator === 'string' ? req.body.creator.trim() : '';
  const rawCategory = typeof req.body?.category === 'string' ? req.body.category.trim() : '';
  const year =
    typeof req.body?.year === 'string' && /^\d{4}$/.test(req.body.year.trim())
      ? req.body.year.trim()
      : String(new Date().getFullYear());
  const description =
    typeof req.body?.description === 'string' ? req.body.description.trim().slice(0, 400) : '';
  const rawUrl = typeof req.body?.videoUrl === 'string' ? req.body.videoUrl.trim() : '';
  const visitorId =
    typeof req.body?.visitorId === 'string' ? req.body.visitorId.trim().slice(0, 48) : '';

  if (!title || title.length > 90) {
    res.status(400).json({ error: 'Please enter a video title (1–90 characters).' });
    return;
  }
  if (!creator || creator.length > 40) {
    res.status(400).json({ error: 'Please enter your name (1–40 characters).' });
    return;
  }

  const normalized = normalizeUserVideoUrl(rawUrl);
  if (!normalized) {
    res.status(400).json({
      error: 'Please upload a video file or paste a valid http/https video link (MP4, YouTube, Vimeo, or Internet Archive).',
    });
    return;
  }

  const allowedCategories = new Set<CommunityVideo['category']>([
    'Cartoon',
    'TV Show',
    'Movie',
    'Short Video',
    'Music & Fun',
  ]);
  const normalizedCat = rawCategory === 'Short Clip' ? 'Short Video' : rawCategory;
  const category = allowedCategories.has(normalizedCat as CommunityVideo['category'])
    ? (normalizedCat as CommunityVideo['category'])
    : 'Short Video';

  const palette = USER_VIDEO_PALETTES[Math.floor(Math.random() * USER_VIDEO_PALETTES.length)];
  const newVideo: CommunityVideo = {
    id: `uv-${crypto.randomUUID()}`,
    title,
    creator,
    category,
    year,
    description: description || `Shared on MyReel by ${creator}.`,
    mp4Url: normalized.mp4Url,
    ...(normalized.embedUrl ? { embedUrl: normalized.embedUrl } : {}),
    posterAccent: palette.accent,
    posterTone: palette.tone,
    sourceType: normalized.sourceType,
    ...(visitorId ? { visitorId } : {}),
    createdAt: new Date().toISOString(),
  };

  try {
    let videosList: CommunityVideo[] = [];
    communityWriteQueue = communityWriteQueue.then(async () => {
      const store = await readCommunityStore();
      store.communityVideos = [newVideo, ...store.communityVideos].slice(0, 150);
      recordActivityInStore(store, {
        visitorId: visitorId || `V-${creator.slice(0, 8)}`,
        displayName: creator,
        action: 'add_video',
        targetId: newVideo.id,
        targetTitle: newVideo.title,
        detail: `${newVideo.category} · ${newVideo.sourceType === 'upload' ? 'Uploaded File' : 'Video Link'}`,
      });
      await writeCommunityStore(store);
      videosList = store.communityVideos;
    });

    await communityWriteQueue;
    res.status(201).json({ ok: true, video: newVideo, videos: videosList });
  } catch {
    res.status(500).json({ error: 'Unable to publish video right now.' });
  }
});

app.delete('/api/user-videos/:id', async (req, res) => {
  const id = req.params.id?.trim();
  const visitorId =
    typeof req.query.visitorId === 'string' ? req.query.visitorId.trim() : '';

  if (!id) {
    res.status(400).json({ error: 'Missing video ID.' });
    return;
  }

  try {
    let removedFileUrl: string | null = null;
    let remaining: CommunityVideo[] = [];
    let notFound = false;
    let forbidden = false;

    communityWriteQueue = communityWriteQueue.then(async () => {
      const store = await readCommunityStore();
      const target = store.communityVideos.find((v) => v.id === id);
      if (!target) {
        notFound = true;
        return;
      }
      if (target.visitorId && target.visitorId !== visitorId) {
        forbidden = true;
        return;
      }
      if (target.mp4Url.startsWith('/uploads/')) {
        removedFileUrl = target.mp4Url;
      }
      store.communityVideos = store.communityVideos.filter((v) => v.id !== id);
      await writeCommunityStore(store);
      remaining = store.communityVideos;
    });

    await communityWriteQueue;
    if (notFound) {
      res.status(404).json({ error: 'Video not found.' });
      return;
    }
    if (forbidden) {
      res.status(403).json({ error: 'Only the person who added this video can remove it.' });
      return;
    }

    if (removedFileUrl) {
      const fileName = path.basename(removedFileUrl);
      await fs.unlink(path.join(UPLOADS_DIR, fileName)).catch(() => {});
    }

    res.json({ ok: true, videos: remaining });
  } catch {
    res.status(500).json({ error: 'Unable to remove video.' });
  }
});

app.get('/api/user-games', async (_req, res) => {
  try {
    const store = await readCommunityStore();
    const sorted = [...store.customGames].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    res.json({ games: sorted });
  } catch {
    res.status(500).json({ error: 'Unable to load custom games.' });
  }
});

app.post('/api/user-games', async (req, res) => {
  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  const creator = typeof req.body?.creator === 'string' ? req.body.creator.trim() : '';
  const rawMode = typeof req.body?.mode === 'string' ? req.body.mode.trim() : '';
  const description =
    typeof req.body?.description === 'string' ? req.body.description.trim().slice(0, 320) : '';
  const visitorId =
    typeof req.body?.visitorId === 'string' ? req.body.visitorId.trim().slice(0, 48) : '';

  if (!title || title.length > 80) {
    res.status(400).json({ error: 'Please enter a game title (1–80 characters).' });
    return;
  }
  if (!creator || creator.length > 40) {
    res.status(400).json({ error: 'Please enter your name (1–40 characters).' });
    return;
  }
  if (rawMode !== 'html' && rawMode !== 'trivia' && rawMode !== 'link') {
    res.status(400).json({ error: 'Please choose a valid game type (HTML5, Trivia, or Link).' });
    return;
  }

  let htmlCode: string | undefined;
  let gameUrl: string | undefined;
  let questions: CustomTriviaQuestion[] | undefined;

  if (rawMode === 'html') {
    const code = typeof req.body?.htmlCode === 'string' ? req.body.htmlCode.trim() : '';
    if (!code || code.length < 10) {
      res.status(400).json({ error: 'Please enter HTML/JS code for your custom game.' });
      return;
    }
    if (code.length > 120000) {
      res.status(400).json({ error: 'Custom game code must be under 120 KB.' });
      return;
    }
    htmlCode = code;
  } else if (rawMode === 'link') {
    const rawUrl = typeof req.body?.gameUrl === 'string' ? req.body.gameUrl.trim() : '';
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error('Invalid protocol');
      }
      gameUrl = parsed.toString();
    } catch {
      res.status(400).json({ error: 'Please enter a valid http/https game URL.' });
      return;
    }
  } else {
    const rawQuestions = Array.isArray(req.body?.questions) ? req.body.questions : [];
    const cleaned: CustomTriviaQuestion[] = [];
    for (const q of rawQuestions.slice(0, 25)) {
      const prompt = typeof q?.prompt === 'string' ? q.prompt.trim().slice(0, 180) : '';
      const opts = Array.isArray(q?.options)
        ? q.options
            .map((o: unknown) => (typeof o === 'string' ? o.trim().slice(0, 80) : ''))
            .filter(Boolean)
        : [];
      const answerIdx = Number.isInteger(q?.answerIdx) ? Number(q.answerIdx) : 0;
      if (prompt && opts.length >= 2 && answerIdx >= 0 && answerIdx < opts.length) {
        cleaned.push({ prompt, options: opts.slice(0, 4), answerIdx });
      }
    }
    if (cleaned.length === 0) {
      res.status(400).json({ error: 'Please add at least 1 complete question with 2+ choices.' });
      return;
    }
    questions = cleaned;
  }

  const palette = USER_VIDEO_PALETTES[Math.floor(Math.random() * USER_VIDEO_PALETTES.length)];
  const newGame: CustomGame = {
    id: `ug-${crypto.randomUUID()}`,
    title,
    creator,
    mode: rawMode,
    description: description || `Built on MyReel by ${creator}.`,
    ...(htmlCode ? { htmlCode } : {}),
    ...(gameUrl ? { gameUrl } : {}),
    ...(questions ? { questions } : {}),
    posterAccent: palette.accent,
    posterTone: palette.tone,
    ...(visitorId ? { visitorId } : {}),
    createdAt: new Date().toISOString(),
  };

  try {
    let gamesList: CustomGame[] = [];
    communityWriteQueue = communityWriteQueue.then(async () => {
      const store = await readCommunityStore();
      store.customGames = [newGame, ...store.customGames].slice(0, 100);
      recordActivityInStore(store, {
        visitorId: visitorId || `V-${creator.slice(0, 8)}`,
        displayName: creator,
        action: 'create_game',
        targetId: newGame.id,
        targetTitle: newGame.title,
        detail: rawMode === 'html' ? 'Custom HTML5 Game' : rawMode === 'trivia' ? 'Custom Quiz Game' : 'Custom Web Game',
      });
      await writeCommunityStore(store);
      gamesList = store.customGames;
    });

    await communityWriteQueue;
    res.status(201).json({ ok: true, game: newGame, games: gamesList });
  } catch {
    res.status(500).json({ error: 'Unable to publish custom game right now.' });
  }
});

app.delete('/api/user-games/:id', async (req, res) => {
  const id = req.params.id?.trim();
  const visitorId =
    typeof req.query.visitorId === 'string' ? req.query.visitorId.trim() : '';

  if (!id) {
    res.status(400).json({ error: 'Missing game ID.' });
    return;
  }

  try {
    let remaining: CustomGame[] = [];
    let notFound = false;
    let forbidden = false;

    communityWriteQueue = communityWriteQueue.then(async () => {
      const store = await readCommunityStore();
      const target = store.customGames.find((g) => g.id === id);
      if (!target) {
        notFound = true;
        return;
      }
      if (target.visitorId && target.visitorId !== visitorId) {
        forbidden = true;
        return;
      }
      store.customGames = store.customGames.filter((g) => g.id !== id);
      await writeCommunityStore(store);
      remaining = store.customGames;
    });

    await communityWriteQueue;
    if (notFound) {
      res.status(404).json({ error: 'Game not found.' });
      return;
    }
    if (forbidden) {
      res.status(403).json({ error: 'Only the creator who published this game can remove it.' });
      return;
    }

    res.json({ ok: true, games: remaining });
  } catch {
    res.status(500).json({ error: 'Unable to remove game.' });
  }
});

const ALLOWED_ACTIONS = new Set([
  'app_open',
  'play_video',
  'search_archive',
  'explore_series',
  'generate_ai_video',
  'unlock_vip',
  'rate_app',
  'comment_video',
  'add_video',
  'play_game',
  'create_game',
]);

app.post('/api/activity/track', async (req, res) => {
  const visitorId = typeof req.body?.visitorId === 'string' ? req.body.visitorId.trim() : '';
  const action = typeof req.body?.action === 'string' ? req.body.action.trim() : '';
  const displayName =
    typeof req.body?.displayName === 'string' ? req.body.displayName.trim() : undefined;
  const targetId = typeof req.body?.targetId === 'string' ? req.body.targetId.trim() : undefined;
  const targetTitle =
    typeof req.body?.targetTitle === 'string' ? req.body.targetTitle.trim() : undefined;
  const detail = typeof req.body?.detail === 'string' ? req.body.detail.trim() : undefined;
  const rawDevice = typeof req.body?.deviceType === 'string' ? req.body.deviceType.trim() : '';
  const deviceType =
    rawDevice === 'Mobile' || rawDevice === 'Installed PWA' ? rawDevice : 'Desktop';

  if (!visitorId || !ALLOWED_ACTIONS.has(action)) {
    res.status(400).json({ error: 'Invalid activity payload.' });
    return;
  }

  try {
    communityWriteQueue = communityWriteQueue.then(async () => {
      const store = await readCommunityStore();
      recordActivityInStore(store, {
        visitorId,
        displayName,
        action,
        targetId,
        targetTitle,
        detail,
        deviceType,
      });
      await writeCommunityStore(store);
    });
    await communityWriteQueue;
    res.status(201).json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Unable to record activity.' });
  }
});

app.get('/api/activity/summary', async (_req, res) => {
  try {
    const store = await readCommunityStore();
    const nowMs = Date.now();
    const fiveMinutesMs = 5 * 60 * 1000;

    const visitorList = Object.values(store.activity.visitors).sort(
      (a, b) => new Date(b.lastSeen).getTime() - new Date(a.lastSeen).getTime()
    );

    const deviceBreakdown = { Desktop: 0, Mobile: 0, 'Installed PWA': 0 };
    let activeNowCount = 0;

    const recentVisitors = visitorList.map((v) => {
      const isOnlineNow = nowMs - new Date(v.lastSeen).getTime() <= fiveMinutesMs;
      if (isOnlineNow) activeNowCount += 1;
      if (v.deviceType === 'Mobile') deviceBreakdown.Mobile += 1;
      else if (v.deviceType === 'Installed PWA') deviceBreakdown['Installed PWA'] += 1;
      else deviceBreakdown.Desktop += 1;
      return {
        ...v,
        isOnlineNow,
      };
    });

    const totalVideoComments = Object.values(store.videoFeedback).reduce(
      (sum, list) => sum + (Array.isArray(list) ? list.length : 0),
      0
    );

    const topWatched = Object.values(store.activity.titlePlays)
      .sort((a, b) => b.plays - a.plays)
      .slice(0, 6);

    res.json({
      totalPeople: visitorList.length,
      activeNowCount,
      totalVideoPlays: store.activity.totalVideoPlays,
      totalAppReviews: store.appReviews.length,
      totalVideoComments,
      totalSearches: store.activity.totalSearches,
      totalAiClips: store.activity.totalAiClips,
      totalGamesPlayed: store.activity.totalGamesPlayed,
      deviceBreakdown,
      topWatched,
      recentVisitors: recentVisitors.slice(0, 12),
      recentEvents: store.activity.recentEvents.slice(0, 20),
    });
  } catch {
    res.status(500).json({ error: 'Unable to load audience summary.' });
  }
});

const MONTHLY_THEMES = [
  { title: 'Retro Sci-Fi & Mystery TV', query: 'twilight zone science fiction', collection: 'classic_tv' },
  { title: 'Golden Age Animation Marathon', query: 'fleischer cartoons', collection: 'classic_cartoons' },
  { title: 'Classic Slapstick Comedy Reels', query: 'buster keaton charlie chaplin', collection: 'feature_films' },
  { title: 'Saturday Morning Cartoon Favorites', query: 'cartoon network', collection: 'classic_cartoons' },
  { title: 'Vintage Television Sitcoms', query: 'i love lucy comedy', collection: 'classic_tv' },
  { title: 'Animated Adventure Classics', query: 'superman animated', collection: 'classic_cartoons' },
  { title: 'Summer Drive-In Feature Nights', query: 'mystery adventure', collection: 'feature_films' },
  { title: 'Classic TV Variety & Broadcasts', query: 'television show classic', collection: 'classic_tv' },
  { title: 'Back-to-School Animation Showcase', query: 'looney tunes merry melodies', collection: 'classic_cartoons' },
  { title: 'October Chills & Classic Thrillers', query: 'vincent price horror', collection: 'feature_films' },
  { title: 'Family Storybook & Jungle Epics', query: 'jungle book adventure', collection: 'feature_films' },
  { title: 'December Holiday Cartoons & Classics', query: 'christmas cartoon classic', collection: 'classic_cartoons' },
];

interface MonthlyEditionPayload {
  monthKey: string;
  monthLabel: string;
  themeTitle: string;
  nextUpdateLabel: string;
  updatedAt: string;
  items: Array<{
    id: string;
    title: string;
    year: string;
    creator: string;
    description: string;
  }>;
}

const monthlyEditionCache = new Map<string, MonthlyEditionPayload>();

app.get('/api/monthly-edition', async (req, res) => {
  const now = new Date();
  const monthIdx = now.getMonth();
  const year = now.getFullYear();
  const monthKey = `${year}-${String(monthIdx + 1).padStart(2, '0')}`;
  const forceRefresh = req.query.refresh === '1';

  if (!forceRefresh && monthlyEditionCache.has(monthKey)) {
    res.json(monthlyEditionCache.get(monthKey));
    return;
  }

  const theme = MONTHLY_THEMES[monthIdx] ?? MONTHLY_THEMES[0];
  const monthLabel = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const nextMonthDate = new Date(year, monthIdx + 1, 1);
  const nextUpdateLabel = nextMonthDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  try {
    const luceneQuery = `(${theme.query}) AND mediatype:movies AND collection:(${theme.collection} OR television OR opensource_movies)`;
    const url =
      `https://archive.org/advancedsearch.php?q=${encodeURIComponent(luceneQuery)}` +
      `&fl[]=identifier,title,year,date,creator,description,downloads` +
      `&sort[]=downloads+desc&rows=8&page=1&output=json`;

    const response = await fetch(url);
    const data = (await response.json()) as { response?: { docs?: ArchiveDoc[] } };
    const docs = data.response?.docs ?? [];

    const items = docs
      .filter((d) => Boolean(d.identifier && d.title))
      .slice(0, 4)
      .map((doc) => {
        const cleanTitle = String(doc.title).trim();
        const titleYearMatch = cleanTitle.match(/\b(19\d{2}|20\d{2})\b/);
        const rawDocYear = doc.year ? String(doc.year).slice(0, 4) : '';
        const fallbackDateYear = doc.date ? String(doc.date).slice(0, 4) : String(year);
        const resolvedYear =
          /^\d{4}$/.test(rawDocYear)
            ? rawDocYear
            : titleYearMatch
              ? titleYearMatch[1]
              : fallbackDateYear;
        const cleanDesc = stripHtml(
          Array.isArray(doc.description) ? doc.description[0] : doc.description
        ).slice(0, 160);
        return {
          id: doc.identifier,
          title: cleanTitle,
          year: resolvedYear,
          creator: Array.isArray(doc.creator)
            ? String(doc.creator[0] ?? 'Internet Archive')
            : String(doc.creator ?? 'Internet Archive'),
          description: cleanDesc || `Monthly Edition feature for ${monthLabel}.`,
        };
      });

    const payload: MonthlyEditionPayload = {
      monthKey,
      monthLabel,
      themeTitle: theme.title,
      nextUpdateLabel,
      updatedAt: new Date().toISOString(),
      items,
    };

    if (items.length > 0) {
      monthlyEditionCache.set(monthKey, payload);
    }
    res.json(payload);
  } catch {
    res.json({
      monthKey,
      monthLabel,
      themeTitle: theme.title,
      nextUpdateLabel,
      updatedAt: new Date().toISOString(),
      items: [],
    });
  }
});

app.get('/api/archive/search', async (req, res) => {
  const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const type = typeof req.query.type === 'string' ? req.query.type : 'all';

  if (!rawQuery) {
    res.status(400).json({ error: 'Please enter a search term.' });
    return;
  }

  try {
    const safeTerm = rawQuery.replace(/[()":]/g, ' ').trim();
    if (!safeTerm) {
      res.status(400).json({ error: 'Please enter a valid search term.' });
      return;
    }

    const words = safeTerm
      .replace(/[^\p{L}\p{N}\s'-]/gu, ' ')
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w.toLowerCase());

    if (words.length === 0) {
      res.status(400).json({ error: 'Please enter a valid search term.' });
      return;
    }

    const andExpr = words.join(' AND ');
    const collectionFilter =
      type === 'tv'
        ? '(collection:(television) OR collection:(classic_tv) OR collection:(tvarchive) OR collection:(tvnews) OR subject:(television) OR subject:(tv))'
        : type === 'cartoons'
          ? 'collection:(animationandcartoons)'
          : type === 'movies'
            ? 'collection:(feature_films)'
            : '';

    const query = collectionFilter
      ? `(${andExpr}) AND ${collectionFilter} AND mediatype:movies`
      : `(${andExpr}) AND mediatype:movies`;

    const url =
      `https://archive.org/advancedsearch.php?q=${encodeURIComponent(query)}` +
      '&fl[]=identifier&fl[]=title&fl[]=year&fl[]=date&fl[]=creator&fl[]=description&fl[]=downloads&fl[]=collection' +
      '&sort[]=downloads+desc&rows=60&page=1&output=json';

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Archive search failed (${response.status})`);
    }
    const data = (await response.json()) as { response?: { docs?: ArchiveDoc[] } };
    const normalizedPhrase = words.join(' ');
    const docs = (data.response?.docs ?? [])
      .map((doc) => {
        const titleText = String(doc.title ?? doc.identifier);
        const titleLower = titleText.toLowerCase();
        const exactPhrase = normalizedPhrase.length > 0 && titleLower.includes(normalizedPhrase) ? 20 : 0;
        const wordHits = words.filter((w) => titleLower.includes(w)).length;
        const score = exactPhrase + wordHits;

        const yearText = doc.year
          ? String(doc.year).slice(0, 4)
          : doc.date
            ? String(doc.date).slice(0, 4)
            : 'TV & Film';

        return {
          id: doc.identifier,
          title: titleText,
          year: yearText,
          creator: Array.isArray(doc.creator)
            ? doc.creator.join(', ')
            : (doc.creator ?? (type === 'tv' ? 'Television Broadcast' : 'Broadcast & Archive')),
          description: stripHtml(
            Array.isArray(doc.description) ? doc.description.join(' ') : doc.description
          ).slice(0, 220),
          downloads: doc.downloads ?? 0,
          _score: score,
        };
      })
      .sort((a, b) => b._score - a._score || b.downloads - a.downloads)
      .slice(0, 24)
      .map(({ _score: _ignored, ...rest }) => rest);

    res.json({ items: docs });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to reach Internet Archive.';
    res.status(502).json({ error: message });
  }
});

app.get('/api/archive/resolve/:id', async (req, res) => {
  const id = req.params.id?.trim();
  if (!id) {
    res.status(400).json({ error: 'Missing item identifier.' });
    return;
  }

  try {
    const response = await fetch(`https://archive.org/metadata/${encodeURIComponent(id)}`);
    if (!response.ok) {
      throw new Error(`Archive metadata unavailable (${response.status})`);
    }
    const data = (await response.json()) as {
      metadata?: {
        title?: string;
        year?: string | number;
        date?: string;
        creator?: string | string[];
        description?: string | string[];
      };
      files?: ArchiveFile[];
    };

    const files = data.files ?? [];
    const playableFiles = files.filter((file) => /\.(mp4|m4v|webm)$/i.test(file.name));
    const mp4Files = playableFiles.filter((file) => file.name.toLowerCase().endsWith('.mp4'));
    const preferredFile =
      mp4Files.find((file) => !file.name.includes('_512kb')) ??
      mp4Files[0] ??
      playableFiles[0] ??
      null;

    const durationSec = preferredFile?.length ? Math.round(Number(preferredFile.length)) : 0;
    const creatorRaw = data.metadata?.creator;
    const descRaw = data.metadata?.description;
    const embedUrl = `https://archive.org/embed/${encodeURIComponent(id)}`;

    res.json({
      id,
      title: data.metadata?.title ?? id,
      year: String(data.metadata?.year ?? data.metadata?.date ?? 'Broadcast').slice(0, 4),
      creator: Array.isArray(creatorRaw) ? creatorRaw.join(', ') : (creatorRaw ?? 'Broadcast & Archive'),
      description: stripHtml(Array.isArray(descRaw) ? descRaw.join(' ') : descRaw),
      durationSeconds: Number.isFinite(durationSec) ? durationSec : 0,
      mp4Url: preferredFile
        ? `https://archive.org/download/${encodeURIComponent(id)}/${preferredFile.name
            .split('/')
            .map(encodeURIComponent)
            .join('/')}`
        : '',
      embedUrl,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to resolve video stream.';
    res.status(502).json({ error: message });
  }
});

app.get('/api/shows/search', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (!q) {
    res.status(400).json({ error: 'Search query is required.' });
    return;
  }

  try {
    const response = await fetch(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(q)}`);
    if (!response.ok) {
      throw new Error(`TVMaze search failed (${response.status})`);
    }
    const results = (await response.json()) as Array<{
      show: {
        id: number;
        name: string;
        premiered?: string;
        status?: string;
        genres?: string[];
        summary?: string;
        network?: { name?: string };
        webChannel?: { name?: string };
        rating?: { average?: number | null };
      };
    }>;

    const shows = results.slice(0, 10).map(({ show }) => ({
      id: show.id,
      name: show.name,
      year: show.premiered ? show.premiered.slice(0, 4) : 'Series',
      status: show.status ?? 'Series',
      genres: show.genres ?? [],
      network: show.network?.name ?? show.webChannel?.name ?? 'Television',
      rating: show.rating?.average ?? null,
      summary: stripHtml(show.summary),
    }));

    res.json({ shows });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to search series.';
    res.status(502).json({ error: message });
  }
});

app.get('/api/shows/watch', async (req, res) => {
  const showName = typeof req.query.show === 'string' ? req.query.show.trim() : '';
  const episodeTitle = typeof req.query.episode === 'string' ? req.query.episode.trim() : '';
  const seasonNum = typeof req.query.season === 'string' ? req.query.season.trim() : '';
  const epNum = typeof req.query.number === 'string' ? req.query.number.trim() : '';

  if (!showName) {
    res.status(400).json({ error: 'Series name is required.' });
    return;
  }

  const buildWords = (text: string) =>
    text
      .replace(/[()":]/g, ' ')
      .replace(/[^\p{L}\p{N}\s'-]/gu, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 1)
      .slice(0, 6);

  const showLowerWords = buildWords(showName).map((w) => w.toLowerCase());

  const pickBestDoc = (docs: ArchiveDoc[]): ArchiveDoc | null => {
    if (docs.length === 0) return null;
    const scored = docs.map((d) => {
      const titleStr = String(d.title ?? '').toLowerCase();
      const titleHits = showLowerWords.filter((w) => titleStr.includes(w)).length;
      const isPromo = /\b(trailer|promo|bumper|commercial|teaser)\b/i.test(titleStr);
      const score = titleHits * 100 - (isPromo ? 50 : 0);
      return { d, score };
    });
    scored.sort((a, b) => b.score - a.score || (b.d.downloads ?? 0) - (a.d.downloads ?? 0));
    return scored[0].d;
  };

  const trySearch = async (terms: string[], titleScoped = false): Promise<ArchiveDoc | null> => {
    if (terms.length === 0) return null;
    const core = titleScoped
      ? `title:(${terms.join(' AND ')}) AND mediatype:movies`
      : `(${terms.join(' AND ')}) AND mediatype:movies`;
    const url =
      `https://archive.org/advancedsearch.php?q=${encodeURIComponent(core)}` +
      '&fl[]=identifier,title,year,date,creator,description,downloads' +
      '&sort[]=downloads+desc&rows=20&page=1&output=json';
    const resp = await fetch(url);
    if (!resp.ok) return null;
    const json = (await resp.json()) as { response?: { docs?: ArchiveDoc[] } };
    return pickBestDoc(json.response?.docs ?? []);
  };

  try {
    const showWords = buildWords(showName);
    const epWords = buildWords(episodeTitle);
    let doc: ArchiveDoc | null = null;
    if (epWords.length > 0) {
      doc = await trySearch([...showWords.slice(0, 3), ...epWords.slice(0, 3)], true);
    }
    if (!doc) {
      doc = await trySearch(showWords, true);
    }
    if (!doc && epWords.length > 0) {
      doc = await trySearch([...showWords.slice(0, 3), ...epWords.slice(0, 3)], false);
    }
    if (!doc) {
      doc = await trySearch(showWords, false);
    }
    if (!doc) {
      res.status(404).json({
        error: `No free full stream matched "${showName}" right now. Try TV & Video Search to browse other broadcasts.`,
      });
      return;
    }

    const metaRes = await fetch(`https://archive.org/metadata/${encodeURIComponent(doc.identifier)}`);
    if (!metaRes.ok) {
      throw new Error('Could not load stream details.');
    }
    const meta = (await metaRes.json()) as {
      metadata?: {
        title?: string;
        year?: string | number;
        date?: string;
        creator?: string | string[];
        description?: string | string[];
      };
      files?: ArchiveFile[];
    };

    const files = meta.files ?? [];
    const playableFiles = files.filter((f) => /\.(mp4|m4v|webm)$/i.test(f.name));
    const mp4Files = playableFiles.filter((f) => f.name.toLowerCase().endsWith('.mp4'));
    const preferred =
      mp4Files.find((f) => !f.name.includes('_512kb')) ??
      mp4Files[0] ??
      playableFiles[0] ??
      null;

    const durationSec = preferred?.length ? Math.round(Number(preferred.length)) : 0;
    const creatorRaw = meta.metadata?.creator ?? doc.creator;
    const descRaw = meta.metadata?.description ?? doc.description;
    const labelSuffix =
      episodeTitle && seasonNum && epNum ? ` · S${seasonNum} E${epNum} (${episodeTitle})` : '';

    res.json({
      id: doc.identifier,
      title: `${meta.metadata?.title ?? doc.title ?? showName}${labelSuffix}`,
      year: String(meta.metadata?.year ?? doc.year ?? meta.metadata?.date ?? 'Broadcast').slice(0, 4),
      creator: Array.isArray(creatorRaw) ? creatorRaw.join(', ') : (creatorRaw ?? showName),
      description:
        stripHtml(Array.isArray(descRaw) ? descRaw.join(' ') : descRaw) ||
        `Watching ${showName} directly on MyReel.`,
      durationSeconds: Number.isFinite(durationSec) ? durationSec : 0,
      mp4Url: preferred
        ? `https://archive.org/download/${encodeURIComponent(doc.identifier)}/${preferred.name
            .split('/')
            .map(encodeURIComponent)
            .join('/')}`
        : '',
      embedUrl: `https://archive.org/embed/${encodeURIComponent(doc.identifier)}`,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to start in-app stream.';
    res.status(502).json({ error: message });
  }
});

app.get('/api/shows/:id/episodes', async (req, res) => {
  const rawId = req.params.id?.trim();
  if (!rawId) {
    res.status(400).json({ error: 'Show identifier is required.' });
    return;
  }

  try {
    const isNumeric = /^\d+$/.test(rawId);
    const url = isNumeric
      ? `https://api.tvmaze.com/shows/${rawId}?embed=episodes`
      : `https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(rawId)}&embed=episodes`;

    const response = await fetch(url);
    if (!response.ok) {
      res.status(404).json({ error: 'Series not found.' });
      return;
    }

    const show = (await response.json()) as {
      id: number;
      name: string;
      premiered?: string;
      status?: string;
      genres?: string[];
      summary?: string;
      network?: { name?: string };
      webChannel?: { name?: string };
      officialSite?: string | null;
      _embedded?: { episodes?: TVMazeEpisode[] };
    };

    const rawEpisodes = show._embedded?.episodes ?? [];
    const seasonsMap = new Map<
      number,
      Array<{
        id: number;
        season: number;
        number: number;
        name: string;
        airdate: string;
        runtime: number;
        summary: string;
      }>
    >();

    for (const ep of rawEpisodes) {
      const list = seasonsMap.get(ep.season) ?? [];
      list.push({
        id: ep.id,
        season: ep.season,
        number: ep.number,
        name: ep.name,
        airdate: ep.airdate ?? 'TBA',
        runtime: ep.runtime ?? 11,
        summary: stripHtml(ep.summary) || 'Episode synopsis unavailable.',
      });
      seasonsMap.set(ep.season, list);
    }

    const seasons = Array.from(seasonsMap.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([seasonNumber, episodes]) => ({
        seasonNumber,
        episodes,
      }));

    res.json({
      id: show.id,
      name: show.name,
      year: show.premiered ? show.premiered.slice(0, 4) : 'Series',
      status: show.status ?? 'Series',
      genres: show.genres ?? [],
      network: show.network?.name ?? show.webChannel?.name ?? 'Television',
      officialSite: show.officialSite ?? null,
      summary: stripHtml(show.summary),
      seasons,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to fetch season guide.';
    res.status(502).json({ error: message });
  }
});

app.post('/api/ai/generate-video', async (req, res) => {
  const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
  const aspectRatio = req.body?.aspectRatio === '9:16' ? '9:16' : '16:9';
  const duration = req.body?.duration === '15s' ? '15s' : '10s';

  if (!prompt) {
    res.status(400).json({ error: 'Please enter a video scene prompt.' });
    return;
  }

  if (!process.env.GEMINI_API_KEY) {
    res.status(403).json({
      error: 'A Gemini API key is required in Settings > Secrets to generate AI videos.',
    });
    return;
  }

  try {
    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const interaction = await ai.interactions.create(
      {
        model: 'gemini-omni-1.2-flash',
        input: prompt,
        background: false,
        store: false,
        stream: false,
        response_format: {
          type: 'video',
          aspect_ratio: aspectRatio,
          duration,
          resolution: '720p',
        },
      },
      { timeout: 300000 }
    );

    const videoPart = interaction.output_video;
    if (videoPart?.data) {
      const mimeType = videoPart.mime_type || 'video/mp4';
      res.json({
        videoDataUrl: `data:${mimeType};base64,${videoPart.data}`,
      });
      return;
    }

    if (videoPart?.uri) {
      res.json({ videoDataUrl: videoPart.uri });
      return;
    }

    res.status(502).json({ error: 'The model did not return a playable video clip.' });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to generate AI video clip.';
    if (message.includes('PERMISSION_DENIED') || message.includes('403')) {
      res.status(403).json({
        error:
          'AI video generation requires a billing-enabled Gemini API key in Settings > Secrets.',
      });
      return;
    }
    if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
      res.status(429).json({
        error:
          'Rate limit or quota reached. Please verify a billing-enabled API key in Settings > Secrets.',
      });
      return;
    }
    res.status(502).json({ error: message });
  }
});

app.get('/robots.txt', (req, res) => {
  const host = req.get('host');
  const proto = req.get('x-forwarded-proto') || req.protocol || 'https';
  const baseUrl = host ? `${proto}://${host}` : '';
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\n${baseUrl ? `Sitemap: ${baseUrl}/sitemap.xml\n` : ''}`
  );
});

app.get('/sitemap.xml', (req, res) => {
  const host = req.get('host');
  const proto = req.get('x-forwarded-proto') || req.protocol || 'https';
  const baseUrl = host ? `${proto}://${host}` : 'https://myreel.app';
  res.type('application/xml').send(
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      `  <url><loc>${baseUrl}/</loc><changefreq>daily</changefreq><priority>1.0</priority></url>\n` +
      `  <url><loc>${baseUrl}/website</loc><changefreq>weekly</changefreq><priority>0.9</priority></url>\n` +
      `</urlset>`
  );
});

app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

async function startServer() {
  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        hmr: hmrDisabled ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`MyReel server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
