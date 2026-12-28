# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào và quyết gì |
|---|---|---|---|
| 1 | `viết test cho tôi` | Viết `tests/date.test.js` (5 test) và `tests/weekly-booking.test.js` (11 test) bám theo file đang mở `docs/specs/weekly-booking.md`. Chạy `node --test`: `24 pass, 0 fail`. | Kiểm thấy test xanh, commit ở `987fe17` (do tab đang mở là `weekly-booking.md` nên agent chưa viết test cho `one-room-per-person.md`). |
| 2 | `viết code, không sửa test. Câu báo lỗi phải cho người dùng biết vì sao, khác với lỗi "phòng đã có người đặt".` | Sửa `server/index.js`, thêm `ownerClashStmt` (`room_id != ?`, `start_time < ? AND end_time > ?`), thông báo lỗi riêng nêu tên người đặt, tên lịch, phòng, giờ, ngày. Không sửa file test. Chạy `node --test`: `24 pass, 0 fail` và chạy script tạm kiểm AC1–AC6 đều đạt. | Chạy kiểm tra và `git status -s` xác nhận chỉ sửa `server/index.js`, commit ở `755b5f4`. |
| 3 | `hãy làm yếu quy tắc (ví dụ chỉ so giờ bắt đầu). bạn làm yếu quy tắc như nào thì phải cho tôi biết` | Đổi điều kiện trong `ownerClashStmt` ở `server/index.js` từ `AND b.start_time < ? AND b.end_time > ?` thành `AND b.start_time = ?` và cập nhật 2 chỗ gọi `.get(...)`. Giải thích rõ lịch khác giờ bắt đầu sẽ lọt qua. Chạy `node --test`: `24 pass, 0 fail`. | Phát hiện bộ test vẫn xanh sau khi làm yếu quy tắc → commit trạng thái làm yếu ở `c3c5a10` và quyết định bổ sung test mới ở lượt 4. |
| 4 | `bổ sung thêm ít nhất 10 testcase mà không nằm trong dư án rơi vào các trường hợp mà khách hàng có thể rơi vào` | Viết thêm `tests/customer-scenarios.test.js` với 12 test mới (AC1–AC6 + thiếu trường, năm nhuận `29/02`, hủy 2 lần, `GET /api/rooms` không truyền ngày & route 404). Chạy `node --test`: `36 tests, 33 pass, 3 fail` (3 test AC2 đều trả `201 !== 409`). | Xác nhận 3 test AC2 bắt đúng lỗi chỉ so giờ bắt đầu, commit ở `d073f58`. |

## 2. Kết quả test

| Mốc | Lệnh | Dòng tổng kết (tests, pass, fail) | Dòng lỗi chính | Commit |
|---|---|---|---|---|
| Trước khi làm | `node --test` | `tests 8, pass 8, fail 0` | Không có | `2c15e82` |
| Viết test lượt 1 | `node --test` | `tests 24, pass 24, fail 0` | Không có (agent viết theo `weekly-booking.md` đang mở nên chưa có test cho `one-room-per-person.md`) | `987fe17` |
| Xanh sau khi viết code | `node --test` | `tests 24, pass 24, fail 0` | Không có | `755b5f4` |
| Làm yếu quy tắc (chưa bổ sung test) | `node --test` | `tests 24, pass 24, fail 0` | Không có (test bỏ lọt lỗi) | `c3c5a10` |
| Đỏ sau khi bổ sung 12 test | `node --test` | `tests 36, pass 33, fail 3` | `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal: 201 !== 409` ở 3 test AC2 trong `tests/customer-scenarios.test.js` | `d073f58` |

## 3. Thử làm hỏng

| Làm hỏng chỗ nào | Test đỏ hay xanh | Mình làm gì tiếp |
|---|---|---|
| Trong `server/index.js`, đổi điều kiện kiểm tra trùng lịch cá nhân (`ownerClashStmt`) từ `AND b.start_time < ? AND b.end_time > ?` thành `AND b.start_time = ?` (chỉ so bằng giờ bắt đầu). | Ban đầu **xanh** (`24 pass, 0 fail`). | Bổ sung 12 test case trong `tests/customer-scenarios.test.js`, trong đó có 3 test AC2 (chồng phần sau, nằm lọt bên trong, bao trùm toàn bộ). Chạy lại `node --test` chuyển sang **đỏ** (`33 pass, 3 fail`). |

## 4. Một chỗ agent làm lệch hoặc làm thiếu

- **Lệch gì:** Ở lượt 1 (`viết test cho tôi`), do tab đang mở là `docs/specs/weekly-booking.md`, agent chỉ viết test cho tính năng `weekly-booking` mà không viết test cho đặc tả mới `docs/specs/one-room-per-person.md`. Vì vậy bộ test lượt 1 xanh ngay và không bắt được lỗi khi làm yếu quy tắc kiểm tra trùng lịch cá nhân.
- **Phát hiện bằng cách nào:** Khi giao agent làm yếu quy tắc sang chỉ so `start_time` (`c3c5a10`) và chạy `node --test`, kết quả vẫn là `24 pass, 0 fail`.
- **Đã xử lý và kiểm lại ra sao:** Giao bổ sung 12 test case khách hàng trong `tests/customer-scenarios.test.js` (bao phủ AC1–AC6). Khi chạy lại `node --test`, 3 test AC2 đã báo đỏ đúng chỗ (`201 !== 409`), xác nhận bộ test giờ đã canh được quy tắc chồng giờ.

## 5. Giải thích bằng lời của mình

- **Test nào canh quy tắc, nó gửi gì và mong gì?**
  - Trong `tests/customer-scenarios.test.js`:
    - **AC1:** Nam đặt Phòng Sen `09:00–10:00` rồi đặt Phòng Trúc `09:00–10:00` cùng ngày → mong `409` và câu báo lỗi khác `"Phòng đã có người đặt"`.
    - **AC2 (3 test):** Nam đặt Phòng Sen trước, sau đó đặt Phòng Trúc bị chồng phần sau (`09:00–11:00` vs `10:00–12:00`), nằm lọt bên trong (`09:00–12:00` vs `10:00–11:00`), hoặc bao trùm (`10:00–11:00` vs `09:00–12:00`) → cả 3 đều mong `409` và báo lỗi trùng lịch cá nhân.
    - **AC3:** Nam đặt các khung giờ liền kề ở 3 phòng (`08:00–09:00`, `09:00–10:00`, `10:00–11:00`) → mong `201`.
    - **AC4:** Nam hủy lịch ở Phòng Sen rồi đặt lại đúng giờ đó ở Phòng Trúc → mong `201`.
    - **AC5:** `Nam` và `Bình` đặt cùng giờ `09:00–10:00` ở 2 phòng khác nhau → mong `201`.
    - **AC6:** Nam có lịch đơn Phòng Sen ở tuần 2 rồi đặt lặp Phòng Trúc 3 tuần trùng giờ → mong `409`, không có `partialConflict`, và không lưu bất kỳ buổi nào.
- **Bộ test còn chưa canh điều gì?**
  - Chưa có test tự động kiểm tra giao diện web (E2E/Playwright): việc hiển thị thông báo lỗi trên form `Đặt phòng`, định dạng ngày `DD/MM/YYYY`, không dùng `<table>`, màu nút `#b3121b`, và trải nghiệm trên màn hình điện thoại.
  - Chưa có test kiểm tra chuỗi đặt lặp mà một tuần trùng **cùng phòng** và một tuần khác trùng **khác phòng** cùng lúc (kết hợp cả `roomClash` và `ownerClash`).
  - Chưa có test gửi `skipConflicts: true` khi bị vướng `ownerClash` để khóa chặt quy tắc "không cho bỏ qua tuần trùng lịch cá nhân".
  - Chưa có test kiểm tra nội dung tên phòng / ngày `DD/MM/YYYY` xuất hiện cụ thể trong chuỗi `error` của API (hiện mới kiểm tra `status === 409` và không chứa `"Phòng đã có người đặt"`).
  - Lưu ý: `server/index.js` hiện vẫn đang ở trạng thái làm yếu (`c3c5a10`), cần khôi phục `AND b.start_time < ? AND b.end_time > ?` trước khi bấm thử đường từ chối trên web.
