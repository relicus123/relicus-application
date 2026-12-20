/**
 * Shared helpers for the Entrance Coaching module.
 */

export function checkHasExamAccess(params: {
  role?: string | null;
  examCategoryId?: string | null;
  userAllowedCategoryIds: string[];
  enrollmentStatus?: string | null;
}): boolean {
  const isAdmin = params.role === "admin";
  const hasCategoryAccess = Boolean(
    params.examCategoryId &&
      params.userAllowedCategoryIds.includes(params.examCategoryId)
  );
  const isEnrolled = params.enrollmentStatus === "active";
  return isAdmin || hasCategoryAccess || isEnrolled;
}

export function getVideoThumbnailUrl(v: any): string | null {
  if (
    v?.thumbnail_url &&
    typeof v.thumbnail_url === "string" &&
    v.thumbnail_url.trim().length > 0
  ) {
    return v.thumbnail_url.trim();
  }
  if (
    v?.thumbnailUrl &&
    typeof v.thumbnailUrl === "string" &&
    v.thumbnailUrl.trim().length > 0
  ) {
    return v.thumbnailUrl.trim();
  }
  const url = v?.url || v?.video_url || "";
  if (!url) return null;

  const ytMatch = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/i
  );
  if (ytMatch && ytMatch[1]) {
    return `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg`;
  }

  const gdMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (gdMatch && gdMatch[1]) {
    return `https://drive.google.com/thumbnail?id=${gdMatch[1]}&sz=w800`;
  }

  return null;
}

export function formatDurationSeconds(seconds?: number | null): string {
  const total = Number(seconds) || 0;
  if (total <= 0) return "10m";
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  if (h > 0) return m > 0 ? `${h}h ${m}m` : `${h}h`;
  return `${Math.max(1, m)}m`;
}
