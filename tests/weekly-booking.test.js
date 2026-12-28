import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {startTestServer} from './support/app-server.js';

let app;
before(async () => { app = await startTestServer(); });
after(async () => { await app.stop(); });

test('số tuần lặp ngoài khoảng 2-12 hoặc không nguyên bị từ chối 400', async () => {
  for (const weeks of [1, 13, 2.5, '3', 0, -2]) {
    const response = await app.book({
      date: '2099-07-06',
      title: 'Tuần không hợp lệ',
      repeatWeekly: true,
      weeks,
    });
    assert.equal(response.status, 400, `Mong đợi 400 với weeks=${JSON.stringify(weeks)}`);
  }
  const saved = (await app.listBookings()).filter((item) => item.title === 'Tuần không hợp lệ');
  assert.equal(saved.length, 0);
});

test('dữ liệu cơ bản không hợp lệ bị chặn trước khi kiểm tra trùng chuỗi', async () => {
  const missingTitle = await app.book({
    date: '2099-07-13',
    title: '',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(missingTitle.status, 400);

  const badDate = await app.book({
    date: '13/07/2099',
    title: 'Sai định dạng ngày',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(badDate.status, 400);

  const badTime = await app.book({
    date: '2099-07-13',
    title: 'Sai giờ',
    startTime: '11:00',
    endTime: '10:00',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(badTime.status, 400);
});

test('đặt lặp qua năm mới gắn chung seriesId và trả về đúng số buổi', async () => {
  const response = await app.book({
    roomId: 2,
    date: '2098-12-28',
    title: 'Họp giao ban năm mới',
    startTime: '09:00',
    endTime: '10:00',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(response.status, 201);
  assert.equal(response.body.createdCount, 3);
  assert.ok(response.body.seriesId);
  assert.deepEqual(response.body.dates, ['2098-12-28', '2099-01-04', '2099-01-11']);

  const saved = (await app.listBookings()).filter((item) => item.title === 'Họp giao ban năm mới');
  assert.equal(saved.length, 3);
  for (const item of saved) {
    assert.equal(item.seriesId, response.body.seriesId);
    assert.equal(item.status, 'booked');
    assert.equal(item.owner, 'Nam');
  }
});

test('trùng một phần tuần trả về partialConflict và đặt các tuần còn trống khi skipConflicts=true', async () => {
  assert.equal(
    (await app.book({
      roomId: 1,
      date: '2099-08-10',
      title: 'Lịch đơn chặn tuần 2',
      startTime: '14:00',
      endTime: '15:00',
    })).status,
    201,
  );

  const preview = await app.book({
    roomId: 1,
    date: '2099-08-03',
    title: 'Chuỗi bỏ qua trùng',
    startTime: '14:00',
    endTime: '15:00',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(preview.status, 409);
  assert.equal(preview.body.partialConflict, true);
  assert.deepEqual(preview.body.conflictDates, ['2099-08-10']);
  assert.deepEqual(preview.body.availableDates, ['2099-08-03', '2099-08-17']);
  assert.equal(
    (await app.listBookings()).filter((item) => item.title === 'Chuỗi bỏ qua trùng').length,
    0,
  );

  const created = await app.book({
    roomId: 1,
    date: '2099-08-03',
    title: 'Chuỗi bỏ qua trùng',
    startTime: '14:00',
    endTime: '15:00',
    repeatWeekly: true,
    weeks: 3,
    skipConflicts: true,
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.createdCount, 2);
  assert.deepEqual(created.body.dates, ['2099-08-03', '2099-08-17']);
  assert.ok(created.body.seriesId);

  const all = await app.listBookings();
  const blocker = all.find((item) => item.title === 'Lịch đơn chặn tuần 2');
  assert.equal(blocker.status, 'booked');
  assert.equal(blocker.seriesId, null);
});

test('skipConflicts=true khi chỉ còn 1 tuần trống vẫn tạo thành công và gắn seriesId', async () => {
  assert.equal((await app.book({roomId: 3, date: '2099-09-07', title: 'Chặn 1'})).status, 201);
  const created = await app.book({
    roomId: 3,
    date: '2099-09-07',
    title: 'Chỉ còn 1 tuần',
    repeatWeekly: true,
    weeks: 2,
    skipConflicts: true,
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.createdCount, 1);
  assert.deepEqual(created.body.dates, ['2099-09-14']);
  assert.ok(created.body.seriesId);
});

test('tất cả các tuần đều trùng trả về 409 không có partialConflict', async () => {
  assert.equal(
    (await app.book({
      roomId: 2,
      date: '2099-10-05',
      title: 'Chuỗi gốc kín',
      repeatWeekly: true,
      weeks: 2,
    })).status,
    201,
  );

  const response = await app.book({
    roomId: 2,
    date: '2099-10-05',
    title: 'Chuỗi trùng toàn bộ',
    repeatWeekly: true,
    weeks: 2,
    skipConflicts: true,
  });
  assert.equal(response.status, 409);
  assert.notEqual(response.body.partialConflict, true);
  assert.equal(
    (await app.listBookings()).filter((item) => item.title === 'Chuỗi trùng toàn bộ').length,
    0,
  );
});

test('lịch đã hủy không chặn khung giờ của chuỗi lặp mới', async () => {
  await app.book({roomId: 1, date: '2099-11-02', title: 'Lịch sẽ hủy trước'});
  const target = (await app.listBookings()).find((item) => item.title === 'Lịch sẽ hủy trước');
  assert.equal(
    (await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'})).status,
    200,
  );

  const response = await app.book({
    roomId: 1,
    date: '2099-11-02',
    title: 'Chuỗi mới không trùng',
    repeatWeekly: true,
    weeks: 2,
  });
  assert.equal(response.status, 201);
  assert.deepEqual(response.body.dates, ['2099-11-02', '2099-11-09']);
});

test('chỉ hủy 1 buổi trong chuỗi mở lại khung giờ trên /api/rooms và giữ các buổi còn lại', async () => {
  const created = await app.book({
    roomId: 1,
    date: '2099-12-07',
    title: 'Chuỗi hủy lẻ',
    startTime: '15:00',
    endTime: '16:00',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(created.status, 201);

  const items = (await app.listBookings()).filter((item) => item.seriesId === created.body.seriesId);
  assert.equal(items.length, 3);

  const cancelRes = await app.api(`/api/bookings/${items[0].id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(cancelRes.status, 200);
  assert.deepEqual(cancelRes.body.cancelledIds, [items[0].id]);

  const afterCancel = (await app.listBookings()).filter((item) => item.seriesId === created.body.seriesId);
  assert.equal(afterCancel[0].status, 'cancelled');
  assert.equal(afterCancel[1].status, 'booked');
  assert.equal(afterCancel[2].status, 'booked');

  const roomsWeek1 = (await app.api('/api/rooms?date=2099-12-07')).body;
  const senWeek1 = roomsWeek1.find((room) => room.id === 1);
  assert.equal(
    senWeek1.bookedSlots.some((slot) => slot.startTime === '15:00' && slot.endTime === '16:00'),
    false,
  );

  const roomsWeek2 = (await app.api('/api/rooms?date=2099-12-14')).body;
  const senWeek2 = roomsWeek2.find((room) => room.id === 1);
  assert.equal(
    senWeek2.bookedSlots.some((slot) => slot.startTime === '15:00' && slot.endTime === '16:00'),
    true,
  );
});

test('hủy các buổi còn lại từ giữa chuỗi giữ buổi trước và bỏ qua buổi đã hủy trước đó', async () => {
  const created = await app.book({
    roomId: 3,
    date: '2100-01-04',
    title: 'Chuỗi hủy còn lại',
    repeatWeekly: true,
    weeks: 4,
  });
  assert.equal(created.status, 201);

  const otherBooking = await app.book({
    roomId: 3,
    date: '2100-01-11',
    title: 'Lịch khác cùng ngày',
    startTime: '11:00',
    endTime: '12:00',
  });
  assert.equal(otherBooking.status, 201);

  const seriesItems = (await app.listBookings()).filter((item) => item.seriesId === created.body.seriesId);
  assert.equal(seriesItems.length, 4);

  // Hủy lẻ buổi thứ 3 trước
  assert.equal(
    (await app.api(`/api/bookings/${seriesItems[2].id}/cancel`, 'PATCH', {scope: 'single'})).status,
    200,
  );

  // Hủy các buổi còn lại từ buổi thứ 2
  const cancelRes = await app.api(`/api/bookings/${seriesItems[1].id}/cancel`, 'PATCH', {scope: 'following'});
  assert.equal(cancelRes.status, 200);
  assert.deepEqual(cancelRes.body.cancelledIds, [seriesItems[1].id, seriesItems[3].id]);

  const all = await app.listBookings();
  const afterSeries = all.filter((item) => item.seriesId === created.body.seriesId);
  assert.deepEqual(
    afterSeries.map((item) => item.status),
    ['booked', 'cancelled', 'cancelled', 'cancelled'],
  );

  const unaffected = all.find((item) => item.title === 'Lịch khác cùng ngày');
  assert.equal(unaffected.status, 'booked');
});

test('hủy các buổi còn lại ở buổi cuối cùng chỉ hủy buổi cuối', async () => {
  const created = await app.book({
    roomId: 2,
    date: '2100-02-01',
    title: 'Chuỗi hủy buổi cuối',
    repeatWeekly: true,
    weeks: 2,
  });
  assert.equal(created.status, 201);

  const items = (await app.listBookings()).filter((item) => item.seriesId === created.body.seriesId);
  const cancelRes = await app.api(`/api/bookings/${items[1].id}/cancel`, 'PATCH', {scope: 'following'});
  assert.equal(cancelRes.status, 200);
  assert.deepEqual(cancelRes.body.cancelledIds, [items[1].id]);

  const afterSeries = (await app.listBookings()).filter((item) => item.seriesId === created.body.seriesId);
  assert.deepEqual(
    afterSeries.map((item) => item.status),
    ['booked', 'cancelled'],
  );
});

test('GET /api/bookings?owner=Nam chỉ trả về lịch của Nam', async () => {
  await app.book({
    roomId: 1,
    owner: 'Hà',
    date: '2100-03-01',
    title: 'Lịch riêng của Hà',
  });
  const namBookings = (await app.api('/api/bookings?owner=Nam')).body;
  assert.ok(namBookings.length > 0);
  assert.equal(namBookings.every((item) => item.owner === 'Nam'), true);
});
