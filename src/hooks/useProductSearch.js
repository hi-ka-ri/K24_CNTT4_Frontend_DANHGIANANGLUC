// Mục 4.3.4c – bản đã sửa của src/ai/useProductSearch_ai.js.
// Sửa: mỗi lần tham số đổi, request cũ bị huỷ bằng AbortController (cleanup của useEffect),
// và kết quả luôn gắn với bộ tham số (key) đã sinh ra nó, nên không bao giờ hiển thị kết quả của từ khoá cũ.
import { useEffect, useState } from 'react';
import axios from 'axios';
import api from '../api/axiosClient.js';

export default function useProductSearch({
  q = '',
  category = '',
  status = '',
  page = 1,
  limit = 12,
} = {}) {
  const [result, setResult] = useState({ key: null, data: [], total: 0, error: null });
  const [reloadCount, setReloadCount] = useState(0);

  const key = [q, category, status, page, limit, reloadCount].join('|');

  useEffect(() => {
    const controller = new AbortController();

    const params = { page, limit };
    if (q) params.q = q;
    if (category) params.category = category;
    if (status) params.status = status;

    api
      .get('/products', { params, signal: controller.signal })
      .then((res) => {
        if (controller.signal.aborted) return;
        setResult({ key, data: res.data.data, total: res.data.total, error: null });
      })
      .catch((err) => {
        if (axios.isCancel(err) || controller.signal.aborted) return; // do mình huỷ, bỏ qua
        setResult({
          key,
          data: [],
          total: 0,
          error: err.response?.data?.message ?? err.message ?? 'Không tải được sản phẩm.',
        });
      });

    return () => controller.abort();
  }, [key, q, category, status, page, limit]);

  // Chưa có kết quả cho đúng bộ tham số hiện tại => đang tải (không dùng lại dữ liệu cũ)
  const loading = result.key !== key;

  return {
    data: loading ? [] : result.data,
    total: result.total, // giữ tổng cũ khi đang tải để thanh phân trang không nhấp nháy
    loading,
    error: loading ? null : result.error,
    reload: () => setReloadCount((n) => n + 1),
  };
}
