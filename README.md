# SpriteForge AI

Ứng dụng web tĩnh chỉnh sửa Sprite Sheet và xem trước hoạt ảnh pixel-art tối ưu cho màn hình cảm ứng điện thoại, triển khai trực tiếp trên **GitHub Pages** không cần build/bundler.

## Cấu trúc thư mục
```text
SpriteForge-AI/
├── index.html
├── css/
│   └── style.css
└── js/
    ├── agent.js
    ├── editor.js
    └── app.js
```

## Tính năng chính
1. **Animation Preview**: Chia lưới theo Cột × Hàng hoặc kích thước pixel, chỉnh FPS (1–60), Loop / Ping-Pong / 1 Lần, nền caro trong suốt, Onion Skinning và khóa render sắc nét (`image-rendering: pixelated`).
2. **Chỉnh sửa Frame trên Mobile**: Timeline cuộn ngang, Copy, Paste, Nhân đôi, Xóa ô, Lật ngang/dọc, Undo 25 bước, Nudge dịch từng pixel (X/Y), bút vẽ 1px, tẩy, hút màu và đổ màu.
3. **AI Agent xử lý cục bộ**: Nhận lệnh tiếng Việt chạy trực tiếp trên `ImageData` (Xóa nền tự động, Căn giữa Bounding Box, Căn đáy chân, Tạo frame Inbetween, Vẽ viền Outline 1px) và lưu tùy chọn API Key trong `localStorage`.
4. **Xuất file**: Tải trực tiếp ảnh `.PNG` nguyên bản và file `.JSON` tọa độ từng frame.
