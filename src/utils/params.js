// Đọc tham số URL an toàn (xử lý page=-3, page=abc, status lạ...).
export function parsePage(raw) {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 ? n : 1;
}

export function parseStatus(raw) {
  return raw === 'active' || raw === 'inactive' ? raw : '';
}
