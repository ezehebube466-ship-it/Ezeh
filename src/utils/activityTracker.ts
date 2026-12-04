export type ActivityAction =
  | 'app_open'
  | 'play_video'
  | 'search_archive'
  | 'explore_series'
  | 'generate_ai_video'
  | 'unlock_vip'
  | 'rate_app'
  | 'comment_video'
  | 'add_video'
  | 'play_game'
  | 'create_game';

const VISITOR_ID_KEY = 'silverreel_visitor_id';
const VIEWER_NAME_KEY = 'silverreel_viewer_name';

export function getVisitorId(): string {
  try {
    const existing = localStorage.getItem(VISITOR_ID_KEY);
    if (existing && existing.length >= 6) {
      return existing;
    }
    const randomPart =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().slice(0, 8).toUpperCase()
        : Math.random().toString(36).slice(2, 10).toUpperCase();
    const id = `V-${randomPart}`;
    localStorage.setItem(VISITOR_ID_KEY, id);
    return id;
  } catch {
    return 'V-GUEST';
  }
}

export function getStoredViewerName(): string {
  try {
    return localStorage.getItem(VIEWER_NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

export function setStoredViewerName(name: string): void {
  const clean = name.trim().slice(0, 40);
  if (!clean) return;
  try {
    localStorage.setItem(VIEWER_NAME_KEY, clean);
  } catch {
    // ignore storage errors
  }
}

export function detectDeviceType(): 'Installed PWA' | 'Mobile' | 'Desktop' {
  if (typeof window === 'undefined') return 'Desktop';
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as { standalone?: boolean }).standalone === true;
  if (isStandalone) return 'Installed PWA';
  if (/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
    return 'Mobile';
  }
  return 'Desktop';
}

export async function trackActivity(params: {
  action: ActivityAction;
  targetId?: string;
  targetTitle?: string;
  detail?: string;
  displayName?: string;
}): Promise<void> {
  try {
    const visitorId = getVisitorId();
    const displayName = params.displayName?.trim() || getStoredViewerName() || undefined;
    await fetch('/api/activity/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        visitorId,
        displayName,
        action: params.action,
        targetId: params.targetId,
        targetTitle: params.targetTitle,
        detail: params.detail,
        deviceType: detectDeviceType(),
      }),
    });
  } catch {
    // non-blocking analytics call
  }
}
