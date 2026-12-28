import assert from 'node:assert/strict';
import {test} from 'node:test';
import {addDaysISO, formatDateVN, generateWeeklyDates} from '../src/date.js';

test('formatDateVN định dạng YYYY-MM-DD sang DD/MM/YYYY', () => {
  assert.equal(formatDateVN('2026-12-14'), '14/12/2026');
  assert.equal(formatDateVN('2027-01-04'), '04/01/2027');
});

test('formatDateVN giữ nguyên chuỗi không hợp lệ hoặc rỗng', () => {
  assert.equal(formatDateVN(''), '');
  assert.equal(formatDateVN(null), '');
  assert.equal(formatDateVN('14/12/2026'), '14/12/2026');
});

test('addDaysISO cộng đúng 7 ngày qua ranh giới năm', () => {
  assert.equal(addDaysISO('2026-12-28', 7), '2027-01-04');
});

test('addDaysISO cộng đúng 7 ngày qua tháng 2 năm thường và năm nhuận', () => {
  assert.equal(addDaysISO('2026-02-23', 7), '2026-03-02');
  assert.equal(addDaysISO('2028-02-23', 7), '2028-03-01');
});

test('generateWeeklyDates tạo đúng số ngày cách nhau 7 ngày', () => {
  assert.deepEqual(
    generateWeeklyDates('2026-12-14', 4),
    ['2026-12-14', '2026-12-21', '2026-12-28', '2027-01-04'],
  );
});
