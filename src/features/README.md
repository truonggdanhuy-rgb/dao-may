# Thư mục `src/features/`

Đây là nơi chứa các **tính năng gameplay mới từ Giai đoạn 2 trở đi**, tách biệt hoàn toàn khỏi lõi đồ họa (`src/engine/`), bản đồ (`src/worlds/`) và trang phục (`src/wardrobe/`).

Ví dụ cấu trúc khi mở rộng:
- `src/features/inventory/` — Túi đồ & vật phẩm thu thập (gỗ, hoa, trái cây, đá)
- `src/features/gathering/` — Tương tác chặt cây nhẹ, hái hoa, câu cá, bắt bọ
- `src/features/save/` — Lưu/tải dữ liệu người chơi (`localStorage` hoặc cloud)
- `src/features/quests/` — Nhiệm vụ hàng ngày trên Đảo Mây
- `src/features/creatures/` — Trứng sinh vật theo mùa (Mùa 1: Rồng Poke 4 trạng thái: Trứng/Cấp 1/Cấp 2 là Pet ăn Súp Nấm, Cấp 3 là Thú cưỡi bay)
- `src/features/mushrooms/` — Danh mục nấm & nấu 7 loại Súp Nấm tại Nồi Súp Lửa Trại

**Quy tắc cho AI sau**: Trứng sinh vật **cũng chính là Pet và Thú cưỡi** — mọi trứng mới đều theo chuẩn 4 trạng thái (`0..2` đi song song Pet, `3` cưỡi trong mục Thú cưỡi) và đặt gọn trong `src/features/creatures/`. Chỉ đặt code logic tính năng mới vào thư mục con phù hợp trong `src/features/` để chủ dự án kéo thả lên GitHub nhanh gọn trong 1–2 lần kéo.
