const express = require('express');
const pool = require('../db');
const router = express.Router();

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const LOCAL_DATE = `(b.start_time AT TIME ZONE 'Asia/Ho_Chi_Minh')::date`;
const WHERE = `WHERE ($1::date IS NULL OR ${LOCAL_DATE} >= $1)
                 AND ($2::date IS NULL OR ${LOCAL_DATE} <= $2)`;
// Doanh thu chỉ tính các lịch đã hoàn thành
const REVENUE = `COALESCE(SUM(b.price) FILTER (WHERE b.status = 'completed'), 0)::float8`;
const BOOKED = `COUNT(*) FILTER (WHERE b.status <> 'cancelled')::int`;

// Thống kê: /api/stats?from=2026-11-01&to=2026-11-30 (bỏ from/to thì tính tất cả)
router.get('/', async (req, res) => {
    const { from, to } = req.query;
    if ((from && !DATE_RE.test(from)) || (to && !DATE_RE.test(to))) {
        return res.status(400).json({ error: 'from và to phải có dạng YYYY-MM-DD' });
    }
    const params = [from || null, to || null];
    try {
        const [summary, byService, byStaff, byDay] = await Promise.all([
            pool.query(
                `SELECT ${BOOKED} AS total_bookings,
                COUNT(*) FILTER (WHERE b.status = 'completed')::int AS completed,
                COUNT(*) FILTER (WHERE b.status = 'cancelled')::int AS cancelled,
                ${REVENUE} AS revenue
         FROM bookings b ${WHERE}`, params),
            pool.query(
                `SELECT sv.id AS service_id, sv.name AS service_name,
                ${BOOKED} AS bookings, ${REVENUE} AS revenue
         FROM bookings b JOIN services sv ON sv.id = b.service_id
         ${WHERE} GROUP BY sv.id, sv.name ORDER BY bookings DESC, sv.id`, params),
            pool.query(
                `SELECT st.id AS staff_id, st.full_name AS staff_name,
                ${BOOKED} AS bookings, ${REVENUE} AS revenue
         FROM bookings b JOIN staff st ON st.id = b.staff_id
         ${WHERE} GROUP BY st.id, st.full_name ORDER BY bookings DESC, st.id`, params),
            pool.query(
                `SELECT ${LOCAL_DATE}::text AS date,
                ${BOOKED} AS bookings, ${REVENUE} AS revenue
         FROM bookings b ${WHERE} GROUP BY ${LOCAL_DATE} ORDER BY ${LOCAL_DATE}`, params),
        ]);
        res.json({
            from: from || null,
            to: to || null,
            summary: summary.rows[0],
            by_service: byService.rows,
            by_staff: byStaff.rows,
            by_day: byDay.rows,
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;