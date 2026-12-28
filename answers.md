# Answers — Bài tập "Một người không giữ hai phòng cùng giờ"

## 1. Tổng quan thực hiện theo Mục 4

| Yêu cầu mục 4 | Tệp / Commit liên quan | Trạng thái |
|---|---|---|
| Ghi ít nhất 4 tiêu chí vào `docs/specs/one-room-per-person.md` | `docs/specs/one-room-per-person.md` (`2c15e82`) | Đã ghi 6 tiêu chí (AC1–AC6) |
| Giao viết test rồi dừng. Đọc lý do đỏ, commit tệp test | `tests/date.test.js`, `tests/weekly-booking.test.js` (`987fe17`) | Đã viết & commit (lưu ý: lượt đầu agent bám `weekly-booking.md` đang mở nên test xanh ngay, chưa có test cho `one-room-per-person.md`) |
| Giao viết code, không sửa test. Câu báo lỗi phải cho biết vì sao, khác với `"Phòng đã có người đặt"` | `server/index.js` (`755b5f4`) | Đã cài đặt kiểm tra trùng lịch cá nhân khác phòng, tách biệt rõ thông báo lỗi |
| Giao agent làm yếu quy tắc (chỉ so giờ bắt đầu), chạy test. Còn xanh thì bổ sung test | `server/index.js` (`c3c5a10`), `tests/customer-scenarios.test.js` (`d073f58`) | Lần chạy đầu còn xanh (`24 pass, 0 fail`) → đã bổ sung 12 test case mới → bắt được 3 lỗi AC2 (`33 pass, 3 fail`) |
| Bấm thử trên web đường bị từ chối, cả đặt một buổi và đặt lặp | Giao diện `Đặt phòng` | Cần kiểm tra tay sau khi khôi phục lại điều kiện chồng giờ trong `server/index.js` |

## 2. Tài liệu đặc tả (`docs/specs/one-room-per-person.md`)

6 tiêu chí nghiệm thu đã ghi:
- **AC1 (Đường từ chối):** Nam đã có lịch `Đã đặt` tại Phòng Sen `09:00–10:00` ngày `2026-12-28`, đặt tiếp Phòng Trúc `09:00–10:00` cùng ngày → từ chối `409`, báo lỗi trùng lịch cá nhân.
- **AC2 (Đường từ chối):** Chồng một phần (ví dụ `09:00–11:00` vs `10:00–12:00` hoặc `09:30–10:30`) → từ chối `409`.
- **AC3 (Ranh giới):** Liền kề (`08:00–09:00`, `09:00–10:00`, `10:00–11:00`) → cho phép `201`.
- **AC4 (Ranh giới):** Trùng giờ với lịch đã ở trạng thái `Đã hủy` → cho phép `201`.
- **AC5 (Đường đúng):** Hai người khác nhau (`Nam` và `Bình`) đặt cùng giờ ở hai phòng khác nhau → cho phép `201`.
- **AC6 (Đường từ chối):** Đặt lặp hằng tuần bị vướng 1 tuần với lịch cá nhân khác phòng → từ chối toàn bộ chuỗi `409`, không tạo bản ghi nào.

## 3. Mã nguồn chính và thông báo lỗi (`server/index.js`)

- Truy vấn `ownerClashStmt` kiểm tra lịch `booked` của cùng `owner` ở phòng khác (`b.room_id != ?`):
  - **Bản đúng (`755b5f4`):** `AND b.start_time < ? AND b.end_time > ?`
  - **Bản làm yếu (`c3c5a10`):** `AND b.start_time = ?` (chỉ so giờ bắt đầu để kiểm tra độ nhạy của bộ test)
- **Đặt 1 buổi bị trùng phòng (cùng phòng):**
  > `Phòng đã có người đặt trong giờ này`
- **Đặt 1 buổi bị trùng lịch cá nhân (khác phòng):**
  > `<owner> đã có lịch "<title>" tại <roomName> trùng giờ (<startTime>–<endTime>) ngày <DD/MM/YYYY>. Mỗi người không thể giữ hai phòng cùng giờ.`
- **Đặt lặp hằng tuần bị trùng lịch cá nhân (khác phòng):**
  > `<owner> đã có lịch khác trùng giờ vào: <DD/MM/YYYY (HH:MM–HH:MM tại roomName), ...>. Không thể đặt chuỗi lặp vì mỗi người không thể giữ hai phòng cùng giờ.`

## 4. Bảng kiểm tra các đường từ chối trên web

*(Thực hiện sau khi khôi phục `AND b.start_time < ? AND b.end_time > ?` trong `server/index.js`)*

| Kịch bản bấm thử | Dữ liệu thử | Kết quả mong đợi trên giao diện |
|---|---|---|
| Đặt 1 buổi trùng giờ khác phòng | Nam đã có `Phòng Sen` `09:00–10:00` ngày `28/12/2026` → đặt `Phòng Trúc` `09:00–10:00` cùng ngày | Hiện thông báo lỗi đỏ nêu rõ Nam đã có lịch tại Phòng Sen trùng giờ, khác với `"Phòng đã có người đặt trong giờ này"`, không tạo lịch mới |
| Đặt 1 buổi chồng giờ một phần khác phòng | Nam đã có `Phòng Sen` `09:00–10:00` → đặt `Phòng Trúc` `09:30–10:30` cùng ngày | Bị từ chối với cùng thông báo lỗi trùng lịch cá nhân |
| Đặt lặp hằng tuần bị vướng 1 tuần khác phòng | Nam đã có lịch đơn `Phòng Sen` `09:00–10:00` ngày `11/01/2027` → đặt lặp `Phòng Trúc` 3 tuần từ `04/01/2027` | Hiện lỗi đỏ chỉ rõ ngày `11/01/2027` bị trùng lịch cá nhân, không mở hộp thoại `"Đặt các tuần còn trống"`, sang `Lịch của tôi` không thấy buổi mới nào |

## 5. Tóm tắt bộ test

| Tệp test | Số test | Phạm vi |
|---|---|---|
| `tests/booking-basics.test.js` | 8 | Luồng đặt phòng cơ bản, chồng giờ cùng phòng, hủy lịch |
| `tests/date.test.js` | 5 | Unit test `formatDateVN`, `addDaysISO`, `generateWeeklyDates` |
| `tests/weekly-booking.test.js` | 11 | Đặt lặp, hợp lệ hóa `weeks`, `skipConflicts`, hủy `single`/`following` |
| `tests/customer-scenarios.test.js` | 12 | AC1–AC6 quy tắc 1 người 1 phòng cùng giờ + các biên thiếu trường, năm nhuận 29/02, hủy 2 lần, `/api/rooms` |
