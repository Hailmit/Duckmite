# 🦆 DUCKMITE! Deluxe

Tựa game bắn trứng lấy cảm hứng từ huyền thoại **PopCap Dynomite! Deluxe**, phiên bản **Vịt Meme & Trứng Trắng Họa Tiết Màu** với giao diện **Minimalist** mượt mà trên cả máy tính lẫn điện thoại.

👉 **Chơi trực tiếp ngay:** https://hailmit.github.io/Duckmite/

---

## ✨ Điểm nổi bật

- **Đồ họa 2.5D & Bối cảnh rừng rậm PopCap:** Thung lũng rừng rậm nắng vàng, núi lửa phun khói, 2 cột tre khắc đá Mayan, và chân vịt màng vàng khổng lồ đạp trần.
- **Trứng trắng họa tiết màu 3D:** 7 màu trứng trắng sứ bóng 3D với hoa văn riêng biệt (ziczac đỏ, sóng xanh dương, sao vàng, đốm xanh lá, vòng tím, sọc cam, thoi hồng) dễ nhận diện nhanh.
- **Trứng đặc biệt:**
  - **Trứng Bom:** Nổ diện rộng 2 vòng lục giác.
  - **Trứng Cầu Vồng (Wild):** Ghép được với mọi màu tiếp xúc.
  - **Trứng Hóa Thạch (Fossil):** Cần cắt chùm làm rớt để giải cứu.
- **Nhân vật Vịt Meme biểu cảm động:**
  - 2 chú vịt trắng meme đứng hai bên ná cao su với 6 biểu cảm động (mặt ngơ, ngại `👉👈`, mắt lim dim, cau có lúc bắn, nhảy cẫng ăn mừng combo, và rưng rưng nước mắt khi sắp thua), mắt tự liếc theo hướng ngắm.
  - Bộ **7 vịt meme cà khịa** ló mặt từ cạnh trái kèm câu thoại hài hước mỗi khi bắn hụt, ăn combo lớn, gặp nguy hiểm hoặc Game Over.
- **Âm thanh Web Audio tổng hợp:** Nhạc nền rừng rậm (tự tăng nhịp khi sắp thua) và hiệu ứng nổ tăng cao độ theo chuỗi combo — không cần tải file âm thanh ngoài.
- **Minimalist UX & Tối ưu di động:** Thanh HUD kính mờ tối giản, tự động zoom trọn khung sân chơi vừa khít màn hình dọc điện thoại.

---

## 🎮 Các chế độ chơi

| Chế độ | Mô tả |
| --- | --- |
| **Endless** | Bắn vô tận, càng lên cấp cao càng mở thêm nhiều họa tiết và tốc độ ép trần tăng dần. |
| **Stomped** | Dọn sạch toàn bộ trứng trên bàn trước khi chân vịt khổng lồ đạp trần xuống vạch nguy hiểm. |
| **Fossil** | Giải đố — làm rớt hết các mảnh hóa thạch cổ đại bị kẹt giữa đám trứng để qua màn. |

---

## 🕹️ Điều khiển

- **Máy tính (PC):**
  - `Di chuột` để ngắm góc (hỗ trợ tia dự đoán bật tường).
  - `Click trái` để bắn trứng.
  - `Click phải` / `Space` / chạm vào ổ trứng kế tiếp để đổi trứng.
  - `P` để tạm dừng.
- **Điện thoại (Mobile):**
  - `Chạm giữ & kéo` để ngắm góc, `thả tay` để bắn (kéo xuống dưới ná để hủy cú bắn).
  - `Chạm vào ổ trứng kế tiếp` hoặc nút `⇄` trên thanh top bar để đổi trứng.

---

## 🚀 Chạy ở máy cá nhân (Local)

Dự án 100% static HTML/CSS/JS thuần, không cần cài đặt thư viện hay build step:

```bash
git clone https://github.com/Hailmit/Duckmite.git
cd Duckmite
python -m http.server 8090
```

Sau đó mở trình duyệt tại `http://localhost:8090/`.

---

## 📁 Cấu trúc thư mục

```text
.
├── index.html          # Giao diện Minimalist & các modal Start / Pause / Game Over
├── style.css           # Stylesheet kính mờ, responsive Desktop & Mobile Portrait
├── game.js             # Engine lưới lục giác (Hex Grid), vật lý nảy tường, BFS nổ & rớt chùm
├── renderer.js         # Renderer Canvas 2D: trứng 3D, vịt meme, chân vịt khổng lồ & VFX
├── audio.js            # Bộ tổng hợp nhạc nền & hiệu ứng âm thanh Web Audio API
└── assets/             # Hình nền rừng rậm & các sprite vịt meme tách nền
```
