import { useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import api from "../api/axiosClient.js";
import ProductTable from "../components/ProductTable.jsx";
import useDebounce from "../hooks/useDebounce.js";
import useProductSearch from "../hooks/useProductSearch.js";
import { parsePage, parseStatus } from "../utils/params.js";

const LIMIT = 12;

export default function ProductsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  // URL là nguồn sự thật của từ khoá, bộ lọc và trang
  const urlQ = searchParams.get("q") ?? "";
  const category = searchParams.get("category") ?? "";
  const status = parseStatus(searchParams.get("status"));
  const pageParam = searchParams.get("page");
  const page = parsePage(pageParam);

  const { data: products, total, loading, error, reload } = useProductSearch({
    q: urlQ,
    category,
    status,
    page,
    limit: LIMIT,
  });

  const [categories, setCategories] = useState([]);
  const [toast, setToast] = useState(location.state?.toast ?? "");

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // ---- Ô tìm kiếm: giữ chữ đang gõ trong state, 300 ms sau khi ngừng gõ mới ghi lên URL ----
  const [text, setText] = useState(urlQ);
  const debouncedText = useDebounce(text, 300);
  const term = debouncedText.trim(); // từ khoá chỉ có khoảng trắng => coi như rỗng

  // Back/Forward hoặc mở URL khác làm q đổi từ bên ngoài => cập nhật ô tìm kiếm
  const [prevUrlQ, setPrevUrlQ] = useState(urlQ);
  if (urlQ !== prevUrlQ) {
    setPrevUrlQ(urlQ);
    if (urlQ !== term) setText(urlQ);
  }

  // Chỉ chạy khi từ khoá (đã debounce) đổi: ghi lên URL và về trang 1
  useEffect(() => {
    setSearchParams((current) => {
      if ((current.get("q") ?? "") === term) return current;
      const next = new URLSearchParams(current);
      if (term) next.set("q", term);
      else next.delete("q");
      next.delete("page");
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term]);

  function updateFilter(name, value) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(name, value);
    else next.delete(name);
    next.delete("page"); // đổi bộ lọc thì về trang 1
    setSearchParams(next);
  }

  function goToPage(nextPage) {
    const next = new URLSearchParams(searchParams);
    if (nextPage > 1) next.set("page", String(nextPage));
    else next.delete("page");
    setSearchParams(next);
  }

  // ---- Danh mục ----
  useEffect(() => {
    const controller = new AbortController();
    api
      .get("/categories", { signal: controller.signal })
      .then((res) => setCategories(res.data))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const categoryNames = Object.fromEntries(categories.map(({ id, name }) => [id, name]));

  // ---- Phân trang ----
  const totalPages = Math.max(1, Math.ceil(total / LIMIT));
  const outOfRange = !loading && !error && total > 0 && page > totalPages;

  // Chuẩn hoá URL: page=-3, page=abc => bỏ/đổi về 1; page=999 => trang cuối
  useEffect(() => {
    if (loading) return;
    let target = null;
    if (outOfRange) target = totalPages;
    else if (pageParam !== null && String(page) !== pageParam) target = page;
    if (target === null) return;
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (target > 1) next.set("page", String(target));
        else next.delete("page");
        return next;
      },
      { replace: true },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, outOfRange, totalPages, page, pageParam]);

  async function confirmDelete() {
    if (!selectedProduct || deleting) return;

    setDeleting(true);
    setDeleteError("");

    try {
      await api.delete(`/products/${selectedProduct.id}`);
      setSelectedProduct(null);
      setToast("Đã xoá sản phẩm");
      reload();
    } catch (err) {
      setDeleteError(err.response?.data?.message ?? "Không xoá được sản phẩm.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <div className="toolbar">
        <h1>Sản phẩm</h1>
        <button
          type="button"
          className="add-button"
          data-testid="add-button"
          onClick={() => navigate("/products/new")}
        >
          Thêm sản phẩm
        </button>
      </div>

      <div className="filters">
        <input
          type="search"
          data-testid="search-input"
          aria-label="Tìm theo tên hoặc SKU"
          placeholder="Tìm theo tên hoặc SKU"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <select
          data-testid="category-filter"
          aria-label="Lọc theo danh mục"
          value={category}
          onChange={(e) => updateFilter("category", e.target.value)}
        >
          <option value="">Tất cả danh mục</option>
          {categories.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        <select
          data-testid="status-filter"
          aria-label="Lọc theo trạng thái"
          value={status}
          onChange={(e) => updateFilter("status", e.target.value)}
        >
          <option value="">Tất cả</option>
          <option value="active">Đang kinh doanh</option>
          <option value="inactive">Ngừng kinh doanh</option>
        </select>
      </div>

      {toast && (
        <p role="status" data-testid="toast">
          {toast}
        </p>
      )}
      {(loading || outOfRange) && <p data-testid="loading">Đang tải sản phẩm…</p>}

      {!loading && !outOfRange && error && (
        <div role="alert" data-testid="error-message">
          <p>{error}</p>
          <button
            type="button"
            data-testid="retry-button"
            onClick={reload}
          >
            Thử lại
          </button>
        </div>
      )}

      {!loading && !outOfRange && !error && total === 0 && (
        <p data-testid="empty-state">Không có sản phẩm.</p>
      )}

      {!loading && !outOfRange && !error && products.length > 0 && (
        <ProductTable
          products={products}
          categoryNames={categoryNames}
          onEdit={(id) => navigate(`/products/${id}/edit`)}
          onDelete={(product) => {
            if (deleting) return;
            setDeleteError("");
            setSelectedProduct(product);
          }}
        />
      )}

      {!error && !outOfRange && total > 0 && (
        <nav className="pagination" data-testid="pagination" aria-label="Phân trang">
          <button
            type="button"
            data-testid="page-prev"
            disabled={page <= 1}
            onClick={() => goToPage(page - 1)}
          >
            Trước
          </button>
          <span data-testid="page-current">
            {page} / {totalPages}
          </span>
          <button
            type="button"
            data-testid="page-next"
            disabled={page >= totalPages}
            onClick={() => goToPage(page + 1)}
          >
            Sau
          </button>
        </nav>
      )}

      {selectedProduct && (
        <section
          role="dialog"
          aria-labelledby="delete-title"
          data-testid="confirm-dialog"
        >
          <h2 id="delete-title">Xác nhận xoá</h2>
          <p>Bạn có muốn xoá {selectedProduct.name}?</p>
          {deleteError && <p role="alert">{deleteError}</p>}

          <button
            type="button"
            data-testid="confirm-no"
            disabled={deleting}
            onClick={() => setSelectedProduct(null)}
          >
            Huỷ
          </button>
          <button
            type="button"
            data-testid="confirm-yes"
            disabled={deleting}
            onClick={confirmDelete}
          >
            {deleting ? "Đang xoá…" : "Đồng ý"}
          </button>
        </section>
      )}
    </>
  );
}