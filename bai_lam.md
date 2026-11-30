# BÀI LÀM – ĐÁNH GIÁ NĂNG LỰC FRONTEND (K24)

- **Mã đề:** 03
- **Họ tên:**
- **Lớp:**
- **Link repository:**
- **Hệ điều hành (Windows/macOS):**
- **Mã commit P2 đã nộp trước phút 90 (gõ `git log --oneline -1`):**
- **Phiên bản Node.js (gõ `node -v`):**

## 4.1. Giao diện danh sách sản phẩm

> Pha 1 – mức AI-0 (không dùng AI).

> Chấm trực tiếp trên mã nguồn thư mục techzone_admin. Đánh dấu `[x]` vào các mục đã làm để tự kiểm tra.

- [x ] 4.1.1. Bố cục trang
- [x ] 4.1.2. Bảng sản phẩm
- [ ] 4.1.3. Định dạng dữ liệu
- [ x] 4.1.4. Hiển thị trên điện thoại

## 4.2. Thêm, sửa, xoá sản phẩm qua API

> Pha 1 – mức AI-0 (không dùng AI).

> Chấm trực tiếp trên mã nguồn thư mục techzone_admin.

- [x ] 4.2.1. Tải danh sách
- [ ] 4.2.2. Form thêm sản phẩm
- [x ] 4.2.3. Gửi form
- [x] 4.2.4. Sửa sản phẩm
- [x] 4.2.5. Xoá sản phẩm

## 4.3. Tìm kiếm, lọc và phân trang

> Pha 2 – mức AI-2 (được dùng AI, ghi nhật ký ở Mục 4.3.5).

> Mục 4.3.1 đến 4.3.3 và ý c của Mục 4.3.4 chấm trực tiếp trên mã nguồn.

- [x] 4.3.1. Tìm kiếm và lọc
- [x] 4.3.2. Phân trang
- [x] 4.3.3. Đồng bộ URL

### 4.3.4. Phản biện mã do AI sinh

#### a) Thao tác làm danh sách hiển thị sai

Các bước thao tác:

```text
1. Chạy `npm run api:cham`, tạm thời cho trang danh sách dùng hook trong src/ai/useProductSearch_ai.js.
2. Mở /products. Gõ "dien" vào ô tìm kiếm (API mất 2,5 giây để trả lời cho từ khoá này).
3. Ngay sau đó (chưa tới 2,5 giây) xoá đi, gõ "laptop" (API trả lời sau 0,1 giây).
4. Đợi khoảng 3 giây rồi nhìn danh sách.
```

Kết quả hiển thị:

```text
Lúc đầu danh sách hiện đúng các Laptop, nhưng sau ~2,5 giây nó bị đổi thành danh sách "Điện thoại ..."
(kết quả của "dien"), trong khi ô tìm kiếm vẫn ghi "laptop".
```

Kết quả đúng:

```text
Danh sách phải luôn là kết quả của từ khoá mới nhất ("laptop"): chỉ có các Laptop.
```

#### b) Vì sao hook hiển thị sai

Hook gửi request mỗi khi tham số đổi nhưng không huỷ và không bỏ qua request cũ. Request "dien" chậm hơn nên về sau cùng, và `setData` của nó chạy sau, ghi đè kết quả của "laptop" (race condition). Ngoài ra `setLoading(false)` của request đến trước làm trang báo đã tải xong trong khi request chậm vẫn còn chạy.

#### c) Hook đã sửa

> Chấm trực tiếp trên file src/hooks/useProductSearch.js và trang danh sách.

- Mỗi lần tham số đổi, `useEffect` tạo một `AbortController` mới, truyền `signal` vào `api.get`, và cleanup gọi `controller.abort()` để huỷ request cũ (lỗi huỷ bị bỏ qua bằng `axios.isCancel`).
- Kết quả được lưu kèm `key` của bộ tham số đã sinh ra nó; `loading = result.key !== key`, nên danh sách không bao giờ hiện kết quả của từ khoá cũ.
- Trang danh sách (src/pages/ProductsPage.jsx) dùng hook này, kèm `useDebounce` (300 ms) và `useSearchParams` để đồng bộ URL.

### 4.3.5. Nhật ký dùng AI (giữ – sửa – loại bỏ)

> Ghi ít nhất 2 lần dùng AI có ảnh hưởng đến mã nộp. Không dùng AI trong Pha 2 thì xoá bảng và ghi "Không sử dụng AI trong Pha 2".

| Lần | Câu lệnh chính gửi cho AI | Đoạn mã hoặc ý AI đưa ra (file) | Quyết định (giữ/sửa/loại bỏ) | Lý do | Bằng chứng kiểm chứng (chạy thử gì, kết quả) |
|---|---|---|---|---|---|
| 1 | "Viết hook useProductSearch đã sửa lỗi race condition: huỷ request cũ bằng AbortController, danh sách luôn khớp từ khoá mới nhất" | src/hooks/useProductSearch.js: cleanup `abort()`, bỏ qua lỗi huỷ, lưu kết quả kèm `key` tham số | Giữ (đổi `loading` thành `result.key !== key` để không dùng dữ liệu cũ) | Cách này giải quyết đúng nguyên nhân ở 4.3.4b và không phụ thuộc thứ tự response | Chạy `api:cham`: gõ "dien" rồi "laptop". Hook AI cuối cùng hiện sai danh sách; hook mới chỉ hiện Laptop. Log của API cho thấy request "dien" bị huỷ |
| 2 | "Đồng bộ ô tìm kiếm với URL: debounce 300 ms, Back/Forward, page=-3, page=999" | src/pages/ProductsPage.jsx, src/hooks/useDebounce.js, src/utils/params.js | Sửa (ghi q lên URL theo từ khoá đã `trim`; page sai thì chuẩn hoá bằng `replace`) | Từ khoá chỉ có khoảng trắng không được gọi API; URL sai không được làm trang hỏng | Chạy thử: gõ liền "dien" chỉ 1 request; "    " không gọi lại; page=-3 về /products; page=999 về page=10; Back trả lại đúng ô tìm kiếm |
| 2 | | | | | |

## Ghi chú (không tính điểm)

- Từ khoá chỉ có khoảng trắng: bị `trim` thành rỗng, không ghi `q` lên URL và không gọi lại API.
- page=-3, page=abc, page=2.5: chuẩn hoá về trang 1 (URL được `replace`, không thêm mục lịch sử).
- page=999 (vượt tổng số trang): sau khi có `total`, tự chuyển về trang cuối (page=10).
- status lạ trên URL: coi như "Tất cả".