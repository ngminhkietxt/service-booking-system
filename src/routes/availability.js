const express = require('express');
const pool = require('../db');
const router = express.Router();

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const STEP = 30;        // mỗi khung giờ cách nhau 30 phút
const TZ = '+07:00';    // giờ Việt Nam

const pad = (n) => String(n).padStart(2, '0');
const hhmm = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const toMin = (t) => {
    const [h, m] = t.split(':');
    return Number(h) * 60 + Number(m);
};

// Xem khung giờ còn trống: /api/availability?service_id=1&date=2026-11-27&staff_id=1
router.get('/', async (req, res) => {
    const { service_id, date, staff_id } = req.query;
    if (!service_id || !DATE_RE.test(date || '')) {
        return res.status(400).json({ error: 'Cần service_id và date (YYYY-MM-DD)' });
    }
    const dayStart = new Date(`${date}T00:00:00${TZ}`);
    if (isNaN(dayStart.getTime())) {
        return res.status(400).json({ error: 'Ngày không hợp lệ' });
    }
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
    const nowMin = (Date.now() - dayStart.getTime()) / 60000;

    try {
        const svc = await pool.query(
            'SELECT id, name, duration_minutes FROM services WHERE id = $1 AND active = TRUE',
            [service_id]
        );
        if (svc.rows.length === 0) {
            return res.status(404).json({ error: 'Không tìm thấy dịch vụ' });
        }
        const service = svc.rows[0];

        // Ca làm việc của các nhân viên làm được dịch vụ này
        const shifts = await pool.query(
            `SELECT sh.staff_id, st.full_name,
              to_char(sh.start_time, 'HH24:MI') AS start_time,
              to_char(sh.end_time, 'HH24:MI') AS end_time
       FROM work_shifts sh
       JOIN staff st ON st.id = sh.staff_id AND st.active = TRUE
       JOIN staff_services ss ON ss.staff_id = sh.staff_id AND ss.service_id = $1
       WHERE sh.work_date = $2 AND ($3::int IS NULL OR sh.staff_id = $3)
       ORDER BY sh.staff_id, sh.start_time`,
            [service_id, date, staff_id || null]
        );

        // Các lịch đã đặt (chưa hủy) trong ngày
        const staffIds = [...new Set(shifts.rows.map((s) => s.staff_id))];
        const booked = await pool.query(
            `SELECT staff_id, start_time, end_time FROM bookings
       WHERE staff_id = ANY($1::int[]) AND status <> 'cancelled'
         AND start_time < $3 AND end_time > $2`,
            [staffIds, dayStart.toISOString(), dayEnd.toISOString()]
        );
        const busy = {};
        for (const b of booked.rows) {
            (busy[b.staff_id] ||= []).push({
                start: (b.start_time.getTime() - dayStart.getTime()) / 60000,
                end: (b.end_time.getTime() - dayStart.getTime()) / 60000,
            });
        }

        // Sinh các khung giờ còn trống
        const byStaff = {};
        for (const sh of shifts.rows) {
            const item = (byStaff[sh.staff_id] ||= {
                staff_id: sh.staff_id,
                staff_name: sh.full_name,
                slots: [],
            });
            const busyList = busy[sh.staff_id] || [];
            for (let m = toMin(sh.start_time); m + service.duration_minutes <= toMin(sh.end_time); m += STEP) {
                if (m <= nowMin) continue; // bỏ giờ đã qua
                if (busyList.some((b) => m < b.end && m + service.duration_minutes > b.start)) continue;
                item.slots.push(hhmm(m));
            }
        }

        res.json({ date, service, staff: Object.values(byStaff) });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;