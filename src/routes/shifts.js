const express = require('express');
const pool = require('../db');
const router = express.Router();

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const SELECT_COLS = `id, staff_id, work_date::text AS work_date,
  to_char(start_time, 'HH24:MI') AS start_time,
  to_char(end_time, 'HH24:MI') AS end_time`;

// Xem ca làm việc (lọc theo staff_id và/hoặc date)
router.get('/', async (req, res) => {
    const { staff_id, date } = req.query;
    try {
        const { rows } = await pool.query(
            `SELECT ${SELECT_COLS} FROM work_shifts
       WHERE ($1::int IS NULL OR staff_id = $1)
         AND ($2::date IS NULL OR work_date = $2)
       ORDER BY work_date, start_time`,
            [staff_id || null, date || null]
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Thiết lập ca làm việc cho nhân viên
router.post('/', async (req, res) => {
    const { staff_id, work_date, start_time, end_time } = req.body;
    if (!staff_id || !DATE_RE.test(work_date || '') ||
        !TIME_RE.test(start_time || '') || !TIME_RE.test(end_time || '')) {
        return res.status(400).json({
            error: 'Cần staff_id, work_date (YYYY-MM-DD), start_time và end_time (HH:MM)',
        });
    }
    if (end_time <= start_time) {
        return res.status(400).json({ error: 'end_time phải sau start_time' });
    }
    try {
        const overlap = await pool.query(
            `SELECT 1 FROM work_shifts
       WHERE staff_id = $1 AND work_date = $2
         AND start_time < $4 AND end_time > $3`,
            [staff_id, work_date, start_time, end_time]
        );
        if (overlap.rows.length > 0) {
            return res.status(409).json({ error: 'Ca này bị trùng với ca đã có của nhân viên' });
        }
        const { rows } = await pool.query(
            `INSERT INTO work_shifts (staff_id, work_date, start_time, end_time)
       VALUES ($1, $2, $3, $4) RETURNING ${SELECT_COLS}`,
            [staff_id, work_date, start_time, end_time]
        );
        res.status(201).json(rows[0]);
    } catch (err) {
        if (err.code === '23503') {
            return res.status(400).json({ error: 'Nhân viên không tồn tại' });
        }
        res.status(500).json({ error: err.message });
    }
});

// Xóa ca làm việc
router.delete('/:id', async (req, res) => {
    try {
        const { rowCount } = await pool.query('DELETE FROM work_shifts WHERE id = $1', [req.params.id]);
        if (rowCount === 0) return res.status(404).json({ error: 'Không tìm thấy ca' });
        res.json({ message: 'Đã xóa ca làm việc' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;