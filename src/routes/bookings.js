const express = require('express');
const pool = require('../db');
const router = express.Router();

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const TZ = '+07:00'; // giờ Việt Nam

const pad = (n) => String(n).padStart(2, '0');
const hhmm = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const toMin = (t) => {
    const [h, m] = t.split(':');
    return Number(h) * 60 + Number(m);
};

// Các bước chuyển trạng thái được phép
const TRANSITIONS = {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['in_progress', 'cancelled'],
    in_progress: ['completed'],
    completed: [],
    cancelled: [],
};

const SELECT_BOOKING = `
  SELECT b.id, b.status, b.price::int AS price, b.note,
    to_char(b.start_time AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI') AS start_time,
    to_char(b.end_time AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI') AS end_time,
    c.full_name AS customer_name, c.phone AS customer_phone,
    st.id AS staff_id, st.full_name AS staff_name,
    sv.id AS service_id, sv.name AS service_name
  FROM bookings b
  JOIN customers c ON c.id = b.customer_id
  JOIN staff st ON st.id = b.staff_id
  JOIN services sv ON sv.id = b.service_id`;

async function getBooking(id) {
    const { rows } = await pool.query(`${SELECT_BOOKING} WHERE b.id = $1`, [id]);
    return rows[0];
}

// Kiểm tra khung giờ hợp lệ: dịch vụ, nhân viên, ca làm việc, giờ chưa qua
async function validateSlot(staffId, serviceId, date, time) {
    if (!DATE_RE.test(date || '') || !TIME_RE.test(time || '')) {
        return { status: 400, error: 'Cần date (YYYY-MM-DD) và time (HH:MM)' };
    }
    const svc = await pool.query(
        'SELECT price, duration_minutes FROM services WHERE id = $1 AND active = TRUE',
        [serviceId]
    );
    if (svc.rows.length === 0) return { status: 404, error: 'Không tìm thấy dịch vụ' };
    const { price, duration_minutes: duration } = svc.rows[0];

    const start = new Date(`${date}T${time}:00${TZ}`);
    if (isNaN(start.getTime())) return { status: 400, error: 'Ngày giờ không hợp lệ' };
    if (start <= new Date()) return { status: 400, error: 'Không thể đặt vào thời điểm đã qua' };

    const endMin = toMin(time) + duration;
    if (endMin >= 1440) return { status: 400, error: 'Lịch phải kết thúc trong cùng ngày' };
    const end = new Date(start.getTime() + duration * 60000);

    const can = await pool.query(
        `SELECT 1 FROM staff_services ss
     JOIN staff s ON s.id = ss.staff_id AND s.active = TRUE
     WHERE ss.staff_id = $1 AND ss.service_id = $2`,
        [staffId, serviceId]
    );
    if (can.rows.length === 0) {
        return { status: 400, error: 'Nhân viên này không làm dịch vụ đã chọn' };
    }

    const shift = await pool.query(
        `SELECT 1 FROM work_shifts
     WHERE staff_id = $1 AND work_date = $2
       AND start_time <= $3::time AND end_time >= $4::time`,
        [staffId, date, time, hhmm(endMin)]
    );
    if (shift.rows.length === 0) {
        return { status: 400, error: 'Nhân viên không có ca làm việc trong khung giờ này' };
    }
    return { ok: true, start, end, price };
}

const CONFLICT_MSG = 'Khung giờ này đã có người đặt, vui lòng chọn giờ khác';

router.param('id', (req, res, next, id) => {
    if (!/^\d+$/.test(id)) return res.status(400).json({ error: 'id không hợp lệ' });
    next();
});

// Tra cứu lịch sử: /api/bookings?phone=...&status=...&date=...
router.get('/', async (req, res) => {
    const { phone, status, date } = req.query;
    if (date && !DATE_RE.test(date)) {
        return res.status(400).json({ error: 'date phải có dạng YYYY-MM-DD' });
    }
    try {
        const { rows } = await pool.query(
            `${SELECT_BOOKING}
       WHERE ($1::text IS NULL OR c.phone = $1)
         AND ($2::text IS NULL OR b.status = $2)
         AND ($3::date IS NULL OR (b.start_time AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = $3)
       ORDER BY b.start_time DESC`,
            [phone || null, status || null, date || null]
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Xem một lịch đặt
router.get('/:id', async (req, res) => {
    try {
        const booking = await getBooking(req.params.id);
        if (!booking) return res.status(404).json({ error: 'Không tìm thấy lịch đặt' });
        res.json(booking);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Đặt lịch
router.post('/', async (req, res) => {
    const { customer_name, customer_phone, customer_email, staff_id, service_id, date, time, note } = req.body;
    if (!customer_name || !customer_phone || !staff_id || !service_id) {
        return res.status(400).json({
            error: 'Cần customer_name, customer_phone, staff_id, service_id, date, time',
        });
    }
    try {
        const slot = await validateSlot(staff_id, service_id, date, time);
        if (!slot.ok) return res.status(slot.status).json({ error: slot.error });

        // Khách mới thì tạo, khách cũ (cùng số điện thoại) thì dùng lại
        const cust = await pool.query(
            `INSERT INTO customers (full_name, phone, email) VALUES ($1, $2, $3)
       ON CONFLICT (phone) DO UPDATE SET email = COALESCE(EXCLUDED.email, customers.email)
       RETURNING id`,
            [customer_name, customer_phone, customer_email || null]
        );
        const ins = await pool.query(
            `INSERT INTO bookings (customer_id, staff_id, service_id, start_time, end_time, price, note)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
            [cust.rows[0].id, staff_id, service_id, slot.start.toISOString(), slot.end.toISOString(), slot.price, note || null]
        );
        res.status(201).json(await getBooking(ins.rows[0].id));
    } catch (err) {
        if (err.code === '23P01') return res.status(409).json({ error: CONFLICT_MSG });
        res.status(500).json({ error: err.message });
    }
});

// Đổi lịch (đổi ngày giờ, có thể đổi nhân viên)
router.put('/:id/reschedule', async (req, res) => {
    const { date, time, staff_id } = req.body;
    try {
        const cur = await pool.query('SELECT * FROM bookings WHERE id = $1', [req.params.id]);
        if (cur.rows.length === 0) return res.status(404).json({ error: 'Không tìm thấy lịch đặt' });
        const booking = cur.rows[0];
        if (!['pending', 'confirmed'].includes(booking.status)) {
            return res.status(409).json({ error: `Không thể đổi lịch đã ở trạng thái ${booking.status}` });
        }
        const newStaff = staff_id || booking.staff_id;
        const slot = await validateSlot(newStaff, booking.service_id, date, time);
        if (!slot.ok) return res.status(slot.status).json({ error: slot.error });

        await pool.query(
            'UPDATE bookings SET staff_id = $1, start_time = $2, end_time = $3 WHERE id = $4',
            [newStaff, slot.start.toISOString(), slot.end.toISOString(), req.params.id]
        );
        res.json(await getBooking(req.params.id));
    } catch (err) {
        if (err.code === '23P01') return res.status(409).json({ error: CONFLICT_MSG });
        res.status(500).json({ error: err.message });
    }
});

// Hủy lịch
router.patch('/:id/cancel', async (req, res) => {
    try {
        const { rows } = await pool.query(
            `UPDATE bookings SET status = 'cancelled'
       WHERE id = $1 AND status IN ('pending', 'confirmed') RETURNING id`,
            [req.params.id]
        );
        if (rows.length === 0) {
            const exists = await getBooking(req.params.id);
            if (!exists) return res.status(404).json({ error: 'Không tìm thấy lịch đặt' });
            return res.status(409).json({ error: `Không thể hủy lịch đã ở trạng thái ${exists.status}` });
        }
        res.json(await getBooking(req.params.id));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Cập nhật trạng thái phục vụ: pending > confirmed > in_progress > completed
router.patch('/:id/status', async (req, res) => {
    const { status } = req.body;
    if (!Object.keys(TRANSITIONS).includes(status)) {
        return res.status(400).json({ error: 'status phải là pending, confirmed, in_progress, completed hoặc cancelled' });
    }
    try {
        const cur = await pool.query('SELECT status FROM bookings WHERE id = $1', [req.params.id]);
        if (cur.rows.length === 0) return res.status(404).json({ error: 'Không tìm thấy lịch đặt' });
        const from = cur.rows[0].status;
        if (!TRANSITIONS[from].includes(status)) {
            return res.status(409).json({ error: `Không thể chuyển từ ${from} sang ${status}` });
        }
        await pool.query('UPDATE bookings SET status = $1 WHERE id = $2', [status, req.params.id]);
        res.json(await getBooking(req.params.id));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;