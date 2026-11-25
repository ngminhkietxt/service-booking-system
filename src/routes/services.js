const express = require('express');
const pool = require('../db');
const router = express.Router();

// Xem danh sách dịch vụ đang hoạt động
router.get('/', async (req, res) => {
    try {
        const { rows } = await pool.query(
            'SELECT * FROM services WHERE active = TRUE ORDER BY id'
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Thêm dịch vụ
router.post('/', async (req, res) => {
    const { name, price, duration_minutes } = req.body;
    if (!name || price == null || !duration_minutes) {
        return res.status(400).json({ error: 'Thiếu name, price hoặc duration_minutes' });
    }
    try {
        const { rows } = await pool.query(
            'INSERT INTO services (name, price, duration_minutes) VALUES ($1, $2, $3) RETURNING *',
            [name, price, duration_minutes]
        );
        res.status(201).json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Sửa dịch vụ
router.put('/:id', async (req, res) => {
    const { name, price, duration_minutes } = req.body;
    try {
        const { rows } = await pool.query(
            `UPDATE services
       SET name = COALESCE($1, name),
           price = COALESCE($2, price),
           duration_minutes = COALESCE($3, duration_minutes)
       WHERE id = $4 RETURNING *`,
            [name, price, duration_minutes, req.params.id]
        );
        if (rows.length === 0) return res.status(404).json({ error: 'Không tìm thấy dịch vụ' });
        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Xóa dịch vụ (chỉ ẩn đi, giữ lại lịch sử đặt lịch)
router.delete('/:id', async (req, res) => {
    try {
        const { rows } = await pool.query(
            'UPDATE services SET active = FALSE WHERE id = $1 RETURNING *',
            [req.params.id]
        );
        if (rows.length === 0) return res.status(404).json({ error: 'Không tìm thấy dịch vụ' });
        res.json({ message: 'Đã xóa dịch vụ', service: rows[0] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;