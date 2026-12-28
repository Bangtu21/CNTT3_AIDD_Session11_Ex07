# Spec: Một người không giữ hai phòng cùng giờ

## 1. Quy tắc nghiệp vụ
- Một người không được giữ hai lịch ở trạng thái "Đã đặt" bị chồng giờ, dù ở hai phòng khác nhau.
- Lịch liền kề (giờ kết thúc của lịch này bằng giờ bắt đầu của lịch kia) và lịch "Đã hủy" không tính là xung đột.
- Áp dụng cho cả đặt một buổi và đặt lặp hằng tuần.

## 2. Quyết định cho đặt lặp hằng tuần
- Nếu có ít nhất một tuần bị chồng giờ với lịch "Đã đặt" khác của chính người đó: **từ chối toàn bộ chuỗi đặt lặp** (không tạo lịch ở các tuần còn lại), đồng thời báo rõ ngày/khung giờ bị vướng.

## 3. Tiêu chí nghiệm thu (Acceptance Criteria)

### AC1 — Chặn đặt hai phòng khác nhau cùng khung giờ (Đường từ chối)
- Given Nam đã có lịch "Đã đặt" tại Phòng Sen từ 09:00 đến 10:00 ngày 2026-12-28.
- When Nam đặt Phòng Trúc từ 09:00 đến 10:00 cùng ngày.
- Then hệ thống từ chối, không tạo lịch mới, và trả về thông báo lỗi nói rõ người đặt đã có lịch khác trùng giờ (khác với lỗi "phòng đã có người đặt").

### AC2 — Chặn lịch chồng một phần, không chỉ trùng giờ bắt đầu (Đường từ chối)
- Given Nam đã có lịch "Đã đặt" tại Phòng Sen từ 09:00 đến 11:00.
- When Nam đặt Phòng Trúc từ 10:00 đến 12:00 (hoặc 09:30 đến 10:30) cùng ngày.
- Then hệ thống từ chối và giữ nguyên thông báo lỗi trùng lịch cá nhân.

### AC3 — Cho phép đặt lịch liền kề (Ranh giới)
- Given Nam đã có lịch "Đã đặt" tại Phòng Sen từ 09:00 đến 10:00.
- When Nam đặt Phòng Trúc từ 10:00 đến 11:00 (hoặc 08:00 đến 09:00) cùng ngày.
- Then hệ thống cho phép đặt thành công.

### AC4 — Cho phép đặt trùng giờ với lịch đã hủy (Ranh giới)
- Given Nam có lịch tại Phòng Sen từ 09:00 đến 10:00 nhưng ở trạng thái "Đã hủy".
- When Nam đặt Phòng Trúc từ 09:00 đến 10:00 cùng ngày.
- Then hệ thống cho phép đặt thành công.

### AC5 — Cho phép hai người khác nhau đặt cùng giờ ở hai phòng khác nhau (Đường đúng)
- Given Nam đã có lịch "Đã đặt" tại Phòng Sen từ 09:00 đến 10:00.
- When Bình đặt Phòng Trúc từ 09:00 đến 10:00 cùng ngày.
- Then hệ thống cho phép đặt thành công.

### AC6 — Đặt lặp hằng tuần bị vướng một tuần (Đường từ chối)
- Given Nam đã có lịch "Đã đặt" tại Phòng Sen từ 09:00 đến 10:00 ở tuần thứ 2.
- When Nam đặt lặp Phòng Trúc từ 09:00 đến 10:00 trong 3 tuần liên tiếp.
- Then hệ thống từ chối toàn bộ 3 tuần, không tạo thêm bản ghi nào, và thông báo lỗi chỉ rõ ngày/tuần bị trùng lịch cá nhân.
