# Đảo Mây — Tài Liệu Quy Chuẩn Đồ Họa, Tối Ưu Máy Yếu & Kiến Trúc Dành Cho AI

> **LƯU Ý BẮT BUỘC DÀNH CHO MỌI AI ĐỌC FILE NÀY**:
> Trước khi sửa code, thêm tính năng, thêm trang phục hoặc mở rộng bản đồ cho **Đảo Mây**, bạn **PHẢI** tuân thủ toàn bộ các quy tắc trong tài liệu này.

---

## 1. Quy Tắc Sống Còn: Chạy Mượt Mọi Máy (Android 10 / 2GB RAM / WebGL1) Mà KHÔNG Giảm Chất Lượng

Game đã từng gặp lỗi trên máy Android 10 (Chrome 138):
`WebGL2: KHÔNG | WebGL1: có | Lỗi: THREE.WebGLRenderer: Error creating WebGL context.`

**Nguyên nhân & Quy tắc cấm tái phạm (giữ nguyên 100% độ đẹp đồ họa trên mọi máy):**
1. **Cố định `three@0.160.0` (và `@types/three@0.160.0`)**:
   - **TUYỆT ĐỐI KHÔNG** nâng cấp lên `three@0.163+` vì từ r163 Three.js đã xóa hỗ trợ WebGL1.
2. **Không tạo Probe WebGL Context phụ trước khi tạo Renderer (`src/engine/rendererSetup.ts`)**:
   - Không tạo `probeCanvas` rồi gọi `loseContext()` trước khi tạo context thật — trên Android 10 / 2GB RAM, thao tác này làm cạn slot WebGL hoặc gây tranh chấp GPU process khiến lần tạo context thật bị lỗi `Error creating WebGL context`.
   - Khi thử fallback từ `webgl2` -> `webgl` -> `experimental-webgl`, **MỖI BƯỚC PHẢI DÙNG MỘT `<canvas>` MỚI RIÊNG BIỆT** (`createFreshCanvas()`), vì một số driver Chromium Android làm hỏng `<canvas>` nếu đã gọi `getContext('webgl2')` thất bại trước đó.
   - **BẮT BUỘC** truyền `failIfMajorPerformanceCaveat: false` ở mọi bước gọi `getContext(...)`.
   - Phải có nấc fallback thuộc tính tối giản `{ failIfMajorPerformanceCaveat: false }` (không ép `alpha: false` / `stencil: false`) cho các driver Android WebView / APK kén cấu hình EGL, và lớp dự phòng cuối cùng dùng `THREE.WebGL1Renderer`.
   - Khi unmount (`CharacterViewport.tsx`), giải phóng sạch GPU bằng `renderer.dispose()` và `WEBGL_lose_context`.
3. **Giữ nguyên chất lượng mỹ thuật — chỉ tối ưu phần cứng thông minh**:
   - Không cắt giảm chi tiết cây, hoa 6 cánh, lá sen, hoa sen 3 tầng hay cỏ thủy sinh trên máy yếu.
   - Thay vào đó: dùng **DPR hợp lý** (`<= 1.25` trên WebGL1 hoặc `deviceMemory <= 2GB`, `1.0` trên Software GL, `<= 1.75` trên máy khỏe) và tắt `antialias` trên WebGL1/RAM thấp.
   - Không bật `renderer.shadowMap.enabled = true`; nhân vật dùng **Blob Shadow** ghim dưới chân.
4. **Chuẩn WebGL1 trong vật liệu & đổ bóng (`src/engine/materials.ts`)**:
   - Mọi `DataTexture` phải dùng `THREE.RGBAFormat` (tuyệt đối không dùng `RedFormat` hay tính năng độc quyền WebGL2).
   - Giữ cel-shading sáng ấm `MeshToonMaterial` với dải sáng `[210, 238, 255]` để lông trắng (Thỏ Trắng) và mây trắng luôn tươi sáng.
5. **Kỹ thuật gộp vẽ bắt buộc (`InstancedMesh` & `mergeGeometries`)**:
   - Mọi vật thể lặp lại (cây, bụi, hoa, cỏ, cỏ thủy sinh, nấm, đá vừa, đá cuội, mây trôi) **bắt buộc** dùng `THREE.InstancedMesh` + `computeBoundingSphere()`.
   - Khi dùng `setColorAt`, màu gốc material phải là `#FFFFFF`.
   - Các chi tiết tĩnh cùng chất liệu của 1 vật thể nên gộp bằng `mergeClean()` (`toNonIndexed()`, xóa `uv`, gọi `mergeGeometries`) để giảm tối đa số draw calls.
6. **UI/HUD & Vòng lặp render**:
   - Tuyệt đối không dùng `backdrop-filter` / `backdrop-blur` đè lên canvas WebGL.
   - Tuyệt đối không cấp phát `new THREE.Vector3()`, `Matrix4`, `Object3D` mới bên trong `tick()`.
   - Game 100% procedural + SVG inline, không phụ thuộc ảnh/model/âm thanh rời bên ngoài gây lỗi 404 hay nặng gói APK.

---

## 2. Định Hướng Mỹ Thuật & Quy Chuẩn Nhân Vật / Thế Giới

- **Phong cách**: **Lil Gator Game** (khối tròn trịa, ấm áp, cel-shading rực nắng) + góc nhìn và nhịp sống **Animal Crossing**.
- **Bối cảnh**: **Đảo Mây trên trời** — **không có biển**. Bao quanh bởi mây trôi, đáy đảo đá phân tầng thuôn nhọn và thác nước đổ ra rìa mây.
- **Nhân vật (`src/characters/characterRig.ts`)**:
  - **Cún Nâu (Nam)** & **Thỏ Trắng (Nữ)**.
  - Nhân vật nhìn về `+Z`, **`-X` là Tay Phải** (cầm Gậy Gỗ, Ô Lá Xanh), **`+X` là Tay Trái** (vẫy tay).
  - **Tuyệt đối không vẽ đế giày/dép tách lớp** — giày/dép vẽ liền một khối tròn mềm ôm bàn chân.
  - Áo phủ trùm hông (`y = 0.025`), quần trong hạ thấp không lộ viền trắng ở eo, mũ ôm đỉnh đầu, balo không vẽ dây đeo vai.
- **Môi trường (`src/worlds/skyIslandStage.ts`)**:
  - Dòng suối đi qua cầu (`|z| <= 1.4`) chảy thẳng Bắc–Nam vuông góc hoàn toàn với **Cầu gỗ vòm**; đường dẫn hai đầu cầu luôn thông thoáng (không có đá/cỏ chắn lối).
  - Mặt nước sạch trong (không vòng bong bóng khí, không vệt trôi lạ), có lá sen lớn viền cong 8 gân, hoa sen 3 tầng cánh nở rộng và 3 loại cỏ thủy sinh (cỏ nến, sậy, hoa thủy sinh) ven bờ.

---

## 3. Quy Chuẩn Sắp Xếp Thư Mục (Chống Lộn Xộn & Tối Ưu Kéo Thả GitHub <= 100 File)

Chủ dự án cập nhật mã nguồn lên GitHub bằng cách **kéo thả trực tiếp trên trình duyệt** (giới hạn tối đa **100 file mỗi lần kéo thả**) và sẽ mở rộng game rất lớn (nhiều map, trang phục, đồ đạc, tính năng). Vì vậy, cấu trúc thư mục được phân tách cố định theo từng mảng:

```text
src/
├── App.tsx                  # Gắn kết tổng thể ứng dụng
├── main.tsx                 # Điểm khởi chạy React
├── index.css                # Tailwind CSS
├── engine/                  # [LÕI ĐỒ HỌA] Render WebGL2/WebGL1, vật liệu cel-shading (hiếm khi sửa)
│   ├── materials.ts
│   └── rendererSetup.ts
├── worlds/                  # [BẢN ĐỒ] Đảo Mây, các đảo phụ, nội thất nhà sau này
│   └── skyIslandStage.ts
├── characters/              # [NHÂN VẬT] Rig, hoạt ảnh, thú cư dân / NPC sau này
│   └── characterRig.ts
├── wardrobe/                # [TRANG PHỤC] Icon & đồ mặc, mũ, balo, phụ kiện cầm tay
│   └── WardrobeItemIcon.tsx
├── features/                # [TÍNH NĂNG MỚI] Túi đồ, hái lượm, câu cá, trồng trọt, nhiệm vụ (GĐ2+)
│   └── README.md
├── components/              # [GIAO DIỆN] Viewport 3D, PhoneHUD, TouchJoystick
│   ├── CharacterViewport.tsx
│   ├── PhoneHUD.tsx
│   └── TouchJoystick.tsx
└── types/                   # [KIỂU DỮ LIỆU & DANH MỤC] Dùng chung giữa các module
    └── character.ts
```

### Quy Tắc Bắt Buộc Cho Các AI Sau Khi Code & Trả Lời Người Dùng:
1. **Phân vùng sạch sẽ**:
   - Sửa/thêm bản đồ -> chỉ chạm `src/worlds/` (và `src/types/` nếu cần).
   - Sửa/thêm trang phục, phụ kiện -> chỉ chạm `src/wardrobe/`, `src/characters/`, `src/types/`.
   - Thêm tính năng gameplay (túi đồ, câu cá, chế tạo, NPC...) -> đặt vào thư mục con gọn trong `src/features/` (ví dụ `src/features/fishing/`).
   - **Không tạo hàng chục file nhỏ vụn vặt**; gộp dữ liệu/item cùng nhóm vào ít file sạch sẽ để mỗi thư mục luôn dưới 30–50 file, không bao giờ chạm ngưỡng 100 file khi kéo thả.
   - **Không lưu ảnh chụp màn hình chat (`public/assets/aistudio/`) vào code game**.
2. **BẮT BUỘC Hướng Dẫn Cập Nhật GitHub Sau Mỗi Lần Sửa/Update**:
   - Cuối mỗi câu trả lời sau khi fix lỗi hoặc cập nhật tính năng mới, AI **PHẢI** liệt kê ngắn gọn, rõ ràng từng bước để chủ dự án kéo thả lên GitHub chỉ trong **1 đến 2 lần kéo**:
     - Nêu chính xác thư mục/file nào vừa thay đổi.
     - Hướng dẫn rõ: bấm vào thư mục cha nào trên GitHub Web rồi kéo thả thư mục con/file nào vào để ghi đè đúng vị trí, không bao giờ bị upload lệch đường dẫn.
     - Nếu có thay đổi `package.json` hoặc cấu hình build (`vite.config.ts`, `index.html`), nhắc rõ để kéo thêm file gốc đó trong 1 lượt.
3. **Sẵn sàng đóng gói APK (`vite.config.ts`)**:
   - Giữ `base: './'` trong `vite.config.ts`, không dùng đường dẫn tuyệt đối `/...` trỏ ra file ngoài không tồn tại để luôn xuất APK Capacitor / chạy offline mượt mà.
