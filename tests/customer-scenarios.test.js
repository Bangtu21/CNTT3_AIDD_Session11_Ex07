import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {startTestServer} from './support/app-server.js';

let app;
before(async () => { app = await startTestServer(); });
after(async () => { await app.stop(); });

test('khách đặt hai phòng khác nhau cùng khung giờ bị từ chối với lỗi riêng (AC1)', async () => {
  assert.equal(
    (await app.book({roomId: 1, owner: 'Nam', title: 'Họp Sen', date: '2097-01-04', startTime: '09:00', endTime: '10:00'})).status,
    201,
  );
  const res = await app.book({roomId: 2, owner: 'Nam', title: 'Họp Trúc', date: '2097-01-04', startTime: '09:00', endTime: '10:00'});
  assert.equal(res.status, 409);
  assert.equal(res.body.error.includes('Phòng đã có người đặt'), false);
});

test('khách đặt phòng khác chồng giờ một phần, bắt đầu muộn hơn phải bị từ chối (AC2)', async () => {
  assert.equal(
    (await app.book({roomId: 1, owner: 'Nam', title: 'Họp dài', date: '2097-01-05', startTime: '09:00', endTime: '11:00'})).status,
    201,
  );
  const res = await app.book({roomId: 2, owner: 'Nam', title: 'Chồng phần sau', date: '2097-01-05', startTime: '10:00', endTime: '12:00'});
  assert.equal(res.status, 409);
  assert.equal(res.body.error.includes('Phòng đã có người đặt'), false);
});

test('khách đặt phòng khác nằm lọt bên trong lịch đã đặt phải bị từ chối (AC2)', async () => {
  assert.equal(
    (await app.book({roomId: 1, owner: 'Nam', title: 'Họp cả sáng', date: '2097-01-06', startTime: '09:00', endTime: '12:00'})).status,
    201,
  );
  const res = await app.book({roomId: 2, owner: 'Nam', title: 'Lọt bên trong', date: '2097-01-06', startTime: '10:00', endTime: '11:00'});
  assert.equal(res.status, 409);
  assert.equal(res.body.error.includes('Phòng đã có người đặt'), false);
});

test('khách đặt phòng khác bao trùm toàn bộ lịch đã đặt phải bị từ chối (AC2)', async () => {
  assert.equal(
    (await app.book({roomId: 1, owner: 'Nam', title: 'Họp giữa buổi', date: '2097-01-07', startTime: '10:00', endTime: '11:00'})).status,
    201,
  );
  const res = await app.book({roomId: 2, owner: 'Nam', title: 'Bao trùm', date: '2097-01-07', startTime: '09:00', endTime: '12:00'});
  assert.equal(res.status, 409);
  assert.equal(res.body.error.includes('Phòng đã có người đặt'), false);
});

test('khách đặt hai phòng khác nhau ở hai khung giờ liền kề đều thành công (AC3)', async () => {
  assert.equal(
    (await app.book({roomId: 1, owner: 'Nam', title: 'Ca giữa', date: '2097-01-08', startTime: '09:00', endTime: '10:00'})).status,
    201,
  );
  assert.equal(
    (await app.book({roomId: 2, owner: 'Nam', title: 'Ca liền trước', date: '2097-01-08', startTime: '08:00', endTime: '09:00'})).status,
    201,
  );
  assert.equal(
    (await app.book({roomId: 3, owner: 'Nam', title: 'Ca liền sau', date: '2097-01-08', startTime: '10:00', endTime: '11:00'})).status,
    201,
  );
});

test('khách hủy lịch ở phòng này rồi đặt lại cùng giờ ở phòng khác thành công (AC4)', async () => {
  assert.equal(
    (await app.book({roomId: 1, owner: 'Nam', title: 'Đổi phòng', date: '2097-01-09', startTime: '09:00', endTime: '10:00'})).status,
    201,
  );
  const oldBooking = (await app.listBookings()).find((item) => item.title === 'Đổi phòng');
  assert.equal(
    (await app.api(`/api/bookings/${oldBooking.id}/cancel`, 'PATCH', {scope: 'single'})).status,
    200,
  );
  assert.equal(
    (await app.book({roomId: 2, owner: 'Nam', title: 'Phòng mới', date: '2097-01-09', startTime: '09:00', endTime: '10:00'})).status,
    201,
  );
});

test('hai người khác nhau đặt cùng giờ ở hai phòng khác nhau đều thành công (AC5)', async () => {
  assert.equal(
    (await app.book({roomId: 1, owner: 'Nam', title: 'Lịch Nam', date: '2097-01-10', startTime: '09:00', endTime: '10:00'})).status,
    201,
  );
  assert.equal(
    (await app.book({roomId: 2, owner: 'Bình', title: 'Lịch Bình', date: '2097-01-10', startTime: '09:00', endTime: '10:00'})).status,
    201,
  );
});

test('khách đặt lặp hằng tuần ở phòng khác bị vướng 1 tuần thì từ chối toàn bộ chuỗi (AC6)', async () => {
  assert.equal(
    (await app.book({roomId: 1, owner: 'Nam', title: 'Chặn tuần 2 khác phòng', date: '2097-02-11', startTime: '09:00', endTime: '10:00'})).status,
    201,
  );
  const res = await app.book({
    roomId: 2,
    owner: 'Nam',
    title: 'Chuỗi AC6',
    date: '2097-02-04',
    startTime: '09:00',
    endTime: '10:00',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(res.status, 409);
  assert.notEqual(res.body.partialConflict, true);
  assert.equal((await app.listBookings()).filter((item) => item.title === 'Chuỗi AC6').length, 0);
});

test('gửi yêu cầu đặt phòng thiếu các trường bắt buộc khác đều trả 400', async () => {
  assert.equal((await app.book({owner: ''})).status, 400);
  assert.equal((await app.book({roomId: null})).status, 400);
  assert.equal((await app.book({startTime: ''})).status, 400);
  assert.equal((await app.book({endTime: ''})).status, 400);
});

test('đặt lặp tối đa 12 tuần qua ngày 29/02 năm nhuận tạo đúng 12 buổi', async () => {
  const res = await app.book({
    roomId: 3,
    owner: 'Lan',
    date: '2096-02-01',
    title: 'Chuỗi năm nhuận',
    startTime: '16:00',
    endTime: '17:00',
    repeatWeekly: true,
    weeks: 12,
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.createdCount, 12);
  assert.equal(res.body.dates.includes('2096-02-29'), true);
  assert.equal(res.body.dates.length, 12);
});

test('khách bấm hủy lại một lịch đã hủy vẫn an toàn và không tạo lỗi', async () => {
  await app.book({roomId: 1, owner: 'Lan', title: 'Hủy hai lần', date: '2097-03-01'});
  const booking = (await app.listBookings()).find((item) => item.title === 'Hủy hai lần');
  const first = await app.api(`/api/bookings/${booking.id}/cancel`, 'PATCH', {scope: 'single'});
  const second = await app.api(`/api/bookings/${booking.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(first.status, 200);
  assert.equal(second.status, 200);
  assert.deepEqual(second.body.cancelledIds, []);
});

test('GET /api/rooms không truyền ngày trả đủ danh sách phòng và route lạ trả 404', async () => {
  const roomsRes = await app.api('/api/rooms');
  assert.equal(roomsRes.status, 200);
  assert.equal(roomsRes.body.length, 3);
  assert.equal(roomsRes.body[0].name, 'Phòng Sen');

  const notFoundRes = await app.api('/api/khong-ton-tai');
  assert.equal(notFoundRes.status, 404);
});
