# Thư mục `src/features/`

Đây là nơi chứa các **tính năng gameplay mới từ Giai đoạn 2 trở đi**, tách biệt hoàn toàn khỏi lõi đồ họa (`src/engine/`), bản đồ (`src/worlds/`) và trang phục (`src/wardrobe/`).

Ví dụ cấu trúc khi mở rộng:
- `src/features/inventory/` — Túi đồ & vật phẩm thu thập (gỗ, hoa, trái cây, đá)
- `src/features/gathering/` — Tương tác chặt cây nhẹ, hái hoa, câu cá, bắt bọ
- `src/features/save/` — Lưu/tải dữ liệu người chơi (`localStorage` hoặc cloud)
- `src/features/quests/` — Nhiệm vụ hàng ngày trên Đảo Mây

**Quy tắc cho AI sau**: Khi thêm một tính năng mới, chỉ đặt code logic vào thư mục con phù hợp trong `src/features/` để chủ dự án có thể kéo thả cập nhật lên GitHub nhanh gọn trong 1–2 lần kéo.
