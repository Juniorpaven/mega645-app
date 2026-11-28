// Đối chiếu trạng thái "nuôi vé" (vé khoá + ngày) giữa máy này và Firestore.
// Mục tiêu: KHÔNG BAO GIỜ để một máy trống (trình duyệt mới, đã xoá dữ liệu…) ghi đè mất vé đã khoá ở máy chủ.
import type { TicketStats } from './strategies';

export type SyncState = {
  currentDay: number;
  lockedMatrix: TicketStats[] | null;
  /** Mốc thời gian (ms) của lần thay đổi gần nhất do người dùng; 0 = chưa có (dữ liệu từ bản cũ) */
  updatedAt: number;
};

/** Chuyển dữ liệu Firestore thành SyncState (chịu được thiếu trường của bản cũ). */
export const parseRemote = (data: Record<string, unknown>): SyncState => ({
  currentDay: typeof data.currentDay === 'number' ? data.currentDay : 1,
  lockedMatrix: Array.isArray(data.lockedMatrix) ? (data.lockedMatrix as TicketStats[]) : null,
  updatedAt: typeof data.lockedUpdatedAt === 'number' ? data.lockedUpdatedAt : 0,
});

/**
 * Lần đối chiếu đầu tiên sau khi mở web: bên nào thắng?
 *  - chưa có bản trên máy chủ            -> máy này
 *  - mốc thời gian máy này mới hơn        -> máy này (ví dụ vừa khoá/mở khoá trước khi kịp đồng bộ)
 *  - mốc thời gian máy chủ mới hơn        -> máy chủ
 *  - bằng nhau (kể cả cả hai đều chưa có mốc, tức dữ liệu từ bản cũ):
 *      "có vé" thắng "trống" => vé còn trên máy này sẽ được khôi phục lên máy chủ, không bị xoá ngược
 */
export const reconcile = (local: SyncState, remote: SyncState | null): 'local' | 'remote' => {
  if (!remote) return 'local';
  if (local.updatedAt > remote.updatedAt) return 'local';
  if (local.updatedAt < remote.updatedAt) return 'remote';
  if (remote.lockedMatrix === null && local.lockedMatrix !== null) return 'local';
  return 'remote';
};
