const express = require('express');
const pool = require('../db');
const router = express.Router();

// Xem danh sách nhân viên
router.get('/', async (req, res) => {
    try {
        const { rows } = await pool.query(
            'SELECT * FROM staff WHERE active = TRUE ORDER BY id'
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Thêm nhân viên
router.post('/', async (req, res) => {
    const { full_name, phone } = req.body;
    if (!full_name) return res.status(400).json({ error: 'Thiếu full_name' });
    try {
        const { rows } = await pool.query(
            'INSERT INTO staff (full_name, phone) VALUES ($1, $2) RETURNING *',
            [full_name, phone]
        );
        res.status(201).json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Sửa nhân viên
router.put('/:id', async (req, res) => {
    const { full_name, phone } = req.body;
    try {
        const { rows } = await pool.query(
            `UPDATE staff
       SET full_name = COALESCE($1, full_name),
           phone = COALESCE($2, phone)
       WHERE id = $3 RETURNING *`,
            [full_name, phone, req.params.id]
        );
        if (rows.length === 0) return res.status(404).json({ error: 'Không tìm thấy nhân viên' });
        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Xóa nhân viên (chỉ ẩn đi)
router.delete('/:id', async (req, res) => {
    try {
        const { rows } = await pool.query(
            'UPDATE staff SET active = FALSE WHERE id = $1 RETURNING *',
            [req.params.id]
        );
        if (rows.length === 0) return res.status(404).json({ error: 'Không tìm thấy nhân viên' });
        res.json({ message: 'Đã xóa nhân viên', staff: rows[0] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Xem các dịch vụ nhân viên làm được
router.get('/:id/services', async (req, res) => {
    try {
        const { rows } = await pool.query(
            `SELECT s.* FROM services s
       JOIN staff_services ss ON ss.service_id = s.id
       WHERE ss.staff_id = $1 AND s.active = TRUE`,
            [req.params.id]
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Gán dịch vụ cho nhân viên (thay thế toàn bộ danh sách cũ)
router.put('/:id/services', async (req, res) => {
    const { service_ids } = req.body;
    if (!Array.isArray(service_ids)) {
        return res.status(400).json({ error: 'service_ids phải là một mảng' });
    }
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        await client.query('DELETE FROM staff_services WHERE staff_id = $1', [req.params.id]);
        for (const sid of service_ids) {
            await client.query(
                'INSERT INTO staff_services (staff_id, service_id) VALUES ($1, $2)',
                [req.params.id, sid]
            );
        }
        await client.query('COMMIT');
        res.json({ staff_id: Number(req.params.id), service_ids });
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: err.message });
    } finally {
        client.release();
    }
});

module.exports = router;