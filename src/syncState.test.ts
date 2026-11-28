import { describe, expect, it } from 'vitest';
import { parseRemote, reconcile, type SyncState } from './syncState';
import type { TicketStats } from './strategies';

const ticket = (numbers: number[]): TicketStats => ({
  numbers, sum: 0, evens: 0, odds: 0, highs: 0, lows: 0, consecutive: false, doublesCount: 0, score: 100, status: 'EXCELLENT', issues: [],
});
const LOCK = [ticket([1, 2, 3, 4, 5, 6])];
const st = (lock: TicketStats[] | null, updatedAt: number, currentDay = 1): SyncState => ({ currentDay, lockedMatrix: lock, updatedAt });

describe('reconcile', () => {
  it('chưa có dữ liệu trên máy chủ => máy này', () => {
    expect(reconcile(st(null, 0), null)).toBe('local');
  });

  it('TRƯỜNG HỢP LỖI CŨ: máy trống mở web, máy chủ đang có vé => lấy vé từ máy chủ, không ghi đè', () => {
    expect(reconcile(st(null, 0), st(LOCK, 0))).toBe('remote');
    expect(reconcile(st(null, 0), st(LOCK, 1000))).toBe('remote');
  });

  it('máy chủ bị ghi đè thành trống (bản cũ) nhưng máy này còn vé => khôi phục từ máy này', () => {
    expect(reconcile(st(LOCK, 0), st(null, 0))).toBe('local');
  });

  it('mốc thời gian mới hơn thắng, kể cả khi mở khoá', () => {
    expect(reconcile(st(null, 2000), st(LOCK, 1000))).toBe('local'); // vừa mở khoá trên máy này
    expect(reconcile(st(LOCK, 1000), st(null, 2000))).toBe('remote'); // đã mở khoá ở máy khác sau đó
  });

  it('bằng mốc, cả hai có vé => theo máy chủ', () => {
    expect(reconcile(st(LOCK, 5), st([ticket([7, 8, 9, 10, 12, 13])], 5))).toBe('remote');
  });
});

describe('parseRemote', () => {
  it('chịu được tài liệu bản cũ thiếu trường', () => {
    expect(parseRemote({})).toEqual({ currentDay: 1, lockedMatrix: null, updatedAt: 0 });
    expect(parseRemote({ rawData: 'x', currentDay: 3, lockedMatrix: null })).toEqual({ currentDay: 3, lockedMatrix: null, updatedAt: 0 });
  });

  it('đọc đủ các trường mới', () => {
    const r = parseRemote({ currentDay: 2, lockedMatrix: LOCK, lockedUpdatedAt: 1234 });
    expect(r.lockedMatrix).toHaveLength(1);
    expect(r.updatedAt).toBe(1234);
  });
});
