# Hướng Dẫn Đưa Game "Đảo Mây" Lên GitHub, Bảo Mật Web & Xuất APK Android

Tài liệu này hướng dẫn chi tiết từng bước từ đầu (dành cho bạn đã có sẵn tài khoản GitHub), giúp bạn:
- Đưa toàn bộ game lên GitHub **chỉ trong 1 lần kéo thả duy nhất**.
- Cập nhật các bản nâng cấp sau này nhanh gọn **trong 1–2 lần kéo thả** (không bị lỗi giới hạn 100 file của GitHub).
- Đăng game lên mạng **bảo mật hơn GitHub công khai** (không ai xem trộm được mã nguồn gốc).
- Xuất thành **file `.apk` cài trên điện thoại Android** sau này.

---

## Phần 1: Chuẩn Bị Thư Mục Trước Khi Upload Lần Đầu (Rất Quan Trọng!)

Khi bạn tải toàn bộ mã nguồn dự án từ AI Studio về máy tính và giải nén ra một thư mục (ví dụ tên là `dao-may`), hãy kiểm tra và **XÓA NGAY** các thư mục nặng/rác sau (nếu thấy có trong máy):
1. Xóa thư mục **`node_modules`** (đây là thư viện cài tạm, nặng hàng chục nghìn file — nếu để lại sẽ vượt quá giới hạn 100 file của GitHub ngay lập tức!).
2. Xóa thư mục **`dist`** hoặc **`build`** (nếu có).
3. Vào trong thư mục **`public/assets/`**, nếu thấy có thư mục **`aistudio`** (chứa các ảnh bạn từng gửi trong khung chat) thì **xóa thư mục `aistudio`** đi (game không dùng tới các ảnh này).

✅ **Kiểm tra lại**: Sau khi xóa 3 chỗ trên, toàn bộ dự án sạch sẽ chỉ còn **khoảng ~20 file** — cực kỳ gọn nhẹ, kéo thả **1 phát là lên hết**!

---

## Phần 2: Đưa Lên GitHub Lần Đầu (Bảo Mật Bằng Private Repo)

1. Đăng nhập vào trang **https://github.com**.
2. Bấm dấu **`+`** ở góc trên bên phải -> chọn **`New repository`**.
3. Điền thông tin:
   - **Repository name**: gõ `dao-may` (viết liền không dấu).
   - **Mục chọn quyền riêng tư (Quan trọng để bảo mật)**: chọn **`Private`** (chỉ mình bạn thấy mã nguồn gốc, người ngoài không thể vào xem hay tải code của bạn).
   - Không cần tích thêm mục nào khác -> bấm nút xanh **`Create repository`**.
4. Ở màn hình tiếp theo, nhìn dòng chữ nhỏ màu xanh dương: **`uploading an existing file`** -> bấm vào đó.
5. Mở thư mục `dao-may` sạch trên máy tính của bạn:
   - Bấm **`Ctrl + A`** (chọn tất cả file và thư mục bên trong `dao-may`, nhớ chọn các file bên TRONG thư mục chứ không kéo nguyên cái vỏ `dao-may`).
   - **Kéo thả 1 lần duy nhất** toàn bộ vào khung có chữ *"Drag files here to add them to your repository"* trên GitHub.
6. Chờ thanh tải chạy xong (~5–10 giây) -> ở ô bên dưới (`Commit changes`), bấm nút xanh **`Commit changes`**.

🎉 **Xong!** Toàn bộ mã nguồn Đảo Mây đã nằm gọn và an toàn trên GitHub của bạn.

---

## Phần 3: Cách Cập Nhật Nhanh Khi Có Bản Fix/Update Mới (Chỉ 1–2 Lần Kéo Thả)

Vì cấu trúc game đã được chia sẵn thành từng ngăn gọn gàng trong thư mục `src/`:
- `src/engine/` : Lõi đồ họa 3D & tối ưu máy yếu
- `src/worlds/` : Bản đồ Đảo Mây & các đảo mới
- `src/characters/` : Nhân vật & hoạt ảnh
- `src/wardrobe/` : Trang phục, mũ, balo, phụ kiện
- `src/features/` : Tính năng chơi mới (câu cá, túi đồ, nhiệm vụ...)
- `src/components/` : Giao diện điện thoại & nút bấm
- `src/types/` : Danh mục vật phẩm dùng chung

### Cách kéo thả cập nhật không bao giờ bị sai đường dẫn:

- **Trường hợp 1 (Khuyên dùng — nhanh nhất, 1 lần kéo):**
  Nếu bản mới chỉ sửa code bên trong game (dù sửa ở 1 hay nhiều mục như Map + Trang phục + Giao diện):
  1. Tải bản mới về, giải nén (không cần quan tâm `node_modules`).
  2. Trên GitHub, mở trang chính của repo `dao-may`.
  3. Bấm **`Add file`** -> **`Upload files`**.
  4. Kéo **nguyên thư mục `src`** từ bản mới thả vào khung upload -> bấm **`Commit changes`**.
  *(Vì `src` được thiết kế gọn nhẹ dưới 100 file nên kéo 1 lần là đè sạch toàn bộ code mới mà không bao giờ sai thư mục!)*

- **Trường hợp 2 (Chỉ cập nhật đúng 1 mảng nhỏ, ví dụ chỉ đổi Map `worlds` hoặc chỉ đổi Trang phục `wardrobe`):**
  1. Trên GitHub, **bấm vào thư mục `src` trước** để đi vào bên trong `dao-may / src`.
  2. Sau đó mới bấm **`Add file`** -> **`Upload files`**.
  3. Kéo đúng thư mục con cần cập nhật (ví dụ `worlds` hoặc `wardrobe`) thả vào -> bấm **`Commit changes`**.
  *(Lưu ý: Phải bấm vào trong `src` trước rồi mới thả thư mục con, nếu đứng ở ngoài cùng mà thả `worlds` thì GitHub sẽ đặt nhầm ra ngoài gốc!)*

- **Trường hợp 3 (Có thêm thư viện mới hoặc sửa file ở ngoài cùng như `package.json`, `index.html`, `vite.config.ts`):**
  - Lần 1: Đứng ở trang chính repo -> kéo các file lẻ ở ngoài cùng (ví dụ `package.json`, `index.html`).
  - Lần 2: Kéo nguyên thư mục `src` -> **`Commit changes`**.
  Tổng cộng chỉ đúng **1–2 lần kéo thả**!

---

## Phần 4: Đăng Game Lên Web Bảo Mật Hơn GitHub Công Khai (Miễn Phí)

Nếu bạn dùng GitHub Pages miễn phí, thường bạn phải để repo ở chế độ `Public` (ai cũng vào đọc được mã nguồn). Để **giấu kín mã nguồn trong GitHub Private** mà vẫn có đường link web cho mọi người chơi thử:

### Cách khuyên dùng: Cloudflare Pages hoặc Vercel (Miễn phí 100%)
1. Vào **https://pages.cloudflare.com** (hoặc **https://vercel.com**), đăng nhập bằng chính tài khoản **GitHub** của bạn.
2. Chọn **`Create application`** / **`Add New Project`** -> chọn repo **`dao-may` (đang ở chế độ Private)**.
3. Cài đặt thông số Build (thường hệ thống tự nhận diện sẵn):
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Bấm **Deploy**.

🔒 **Tại sao cách này bảo mật hơn hẳn?**
- Mã nguồn thật (`src/`) vẫn nằm khóa kín trong GitHub **Private** — không ai nhìn thấy hay copy dự án gốc của bạn được.
- Người chơi khi vào link game chỉ nhận được file đã đóng gói/rút gọn (`dist/`), đồng thời chạy qua HTTPS tốc độ cao trên điện thoại Android/iPhone.
- Mỗi lần bạn kéo thả update lên GitHub, web game tự động cập nhật bản mới sau ~30 giây!

---

## Phần 5: Cách Xuất File `.apk` Cho Android Sau Này (Bằng Capacitor)

Dự án **Đảo Mây** đã được cấu hình sẵn `base: './'` trong `vite.config.ts` và không phụ thuộc file server rời, nên có thể đóng gói thẳng thành ứng dụng Android **`.apk` chạy offline mượt mà** bằng công cụ chính chủ **Capacitor**.

### Cách làm trên máy tính (khi bạn muốn xuất APK):
1. Cài sẵn **Node.js** và **Android Studio** trên máy tính.
2. Mở Terminal/CMD ngay trong thư mục gốc `dao-may` và chạy lần lượt từng lệnh:
   ```bash
   # Cài thư viện dự án
   npm install

   # Đóng gói bản web hoàn chỉnh vào thư mục dist/
   npm run build

   # Cài Capacitor (chỉ cần làm 1 lần đầu)
   npm install @capacitor/core
   npm install -D @capacitor/cli @capacitor/android

   # Khởi tạo cấu hình app Android (chỉ cần làm 1 lần đầu)
   npx cap init "Dao May" "com.daomay.game" --web-dir dist
   npx cap add android
   ```
3. Mỗi lần có bản cập nhật mới từ GitHub muốn xuất lại APK mới, chỉ cần chạy:
   ```bash
   npm run build
   npx cap sync android
   npx cap open android
   ```
4. Khi **Android Studio** mở lên:
   - Đợi thanh tải phía dưới chạy xong.
   - Trên thanh menu trên cùng chọn **`Build`** -> **`Build Bundle(s) / APK(s)`** -> **`Build APK(s)`**.
   - Bấm **`locate`** ở góc dưới bên phải để lấy file **`app-debug.apk`** (hoặc dùng **`Generate Signed Bundle / APK`** nếu muốn phát hành lên Google Play).

> **Mẹo thêm nếu máy tính yếu không cài nổi Android Studio**:
> Sau này khi muốn xuất APK, bạn chỉ cần bảo AI viết thêm **1 file GitHub Actions workflow** (`.github/workflows/build-apk.yml`). Khi đó, chính máy chủ miễn phí của GitHub sẽ tự build file `.apk` cho bạn tải về ngay trên trình duyệt mà máy tính bạn không cần cài Android Studio!
