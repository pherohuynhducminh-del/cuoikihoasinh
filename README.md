# CUỐI KÌ HÓA SINH V2.0

Web ôn tập độc lập, chuyển kiến trúc Unified Learning & Focus Touch của Hóa Sinh 2 (bản nguồn `50d9a2c0103658bcba8108c6423ed70864e25edb`) sang ngân hàng cuối kì.

## Dữ liệu và chức năng

- M1 gồm 980 câu, 14 bài, 70 câu mỗi bài. S1 có 210 câu và S2 có 770 câu. Nội dung câu, phương án A–D, đáp án, giải thích, mẹo và ID nguồn giữ nguyên. Đối chiếu lại từng bản ghi với hai mảng câu hỏi trong HTML gốc của M1. Việc đối chiếu xác nhận tính toàn vẹn sao chép, chưa xác nhận đáp án về mặt học thuật.
- Học theo bài hoặc nhóm M1, học toàn bộ/ngẫu nhiên, chưa làm, làm lại, đánh dấu, ôn sai theo nhóm, bài hoặc toàn môn. Nhóm thiếu nhãn gốc được hiển thị dưới “Câu không có nhãn nhóm”.
- Focus Touch, chấm ngay hoặc kiểm tra theo tùy chọn, giải thích và mẹo theo nguồn, thẻ ghi nhớ, thi thử, đáp án, thống kê, giao diện sáng/tối, sao lưu và khôi phục.
- Dùng khóa lưu tiến độ, định danh bản sao lưu và tên cache riêng. Có PWA và lưu tài nguyên ngoại tuyến sau lần tải thành công.

## Xây dựng và kiểm thử

```sh
npm ci
npm run build
npx playwright install --with-deps chromium webkit
npm test
```

`data/bank.json` là bản M1 nguyên byte. `npm run build` kiểm SHA-256 theo báo cáo M1 và tái tạo `bank.js` cho trình duyệt. Web chạy tĩnh, GitHub Pages không cần chạy npm. Bộ kiểm thử dùng Chromium desktop và WebKit với cấu hình iPhone/iPad. Các phép thử phủ dữ liệu, học và tiếp tục phiên, ôn sai 3 phạm vi, giải thích/mẹo, chấm thi, nguồn gốc lưu trữ riêng và truy cập ngoại tuyến.

## GitHub Pages

Dùng **Settings → Pages → Deploy from a branch → main → /(root)**. URL dự kiến sau khi Pages xuất bản thành công là `https://pherohuynhducminh-del.github.io/cuoikihoasinh/`. Kiểm tra trên Safari iPhone/iPad thật sau khi có bản HTTPS công khai.
