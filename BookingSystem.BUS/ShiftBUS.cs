using System.Globalization;
using BookingSystem.DAO;
using BookingSystem.DAO.Models;
using BookingSystem.DTO;

namespace BookingSystem.BUS;

public class ShiftBUS
{
    private readonly ShiftDAO _dao;
    private readonly StaffDAO _staffDao;

    public ShiftBUS(ShiftDAO dao, StaffDAO staffDao)
    {
        _dao = dao;
        _staffDao = staffDao;
    }

    private static DateOnly ParseDate(string s) =>
        DateOnly.TryParseExact(s, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var d)
            ? d : throw new BusinessException(400, "Ngày phải có dạng yyyy-MM-dd");

    private static TimeOnly ParseTime(string s) =>
        TimeOnly.TryParseExact(s, "HH:mm", CultureInfo.InvariantCulture, DateTimeStyles.None, out var t)
            ? t : throw new BusinessException(400, "Giờ phải có dạng HH:mm (ví dụ 09:00)");

    private static ShiftResponse ToResponse(WorkShift w) => new()
    {
        Id = w.Id,
        StaffId = w.StaffId,
        StaffName = w.Staff.FullName,
        WorkDate = w.WorkDate.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
        StartTime = w.StartTime.ToString("HH:mm", CultureInfo.InvariantCulture),
        EndTime = w.EndTime.ToString("HH:mm", CultureInfo.InvariantCulture)
    };

    public async Task<List<ShiftResponse>> GetAsync(int? staffId, string? date)
    {
        DateOnly? d = string.IsNullOrWhiteSpace(date) ? null : ParseDate(date);
        return (await _dao.GetAsync(staffId, d)).Select(ToResponse).ToList();
    }

    public async Task<ShiftResponse> CreateAsync(ShiftRequest req)
    {
        var date = ParseDate(req.WorkDate);
        var start = ParseTime(req.StartTime);
        var end = ParseTime(req.EndTime);

        if (end <= start)
            throw new BusinessException(400, "EndTime phải sau StartTime");
        if (await _staffDao.GetByIdAsync(req.StaffId) == null)
            throw new BusinessException(400, "Nhân viên không tồn tại");
        if (await _dao.HasOverlapAsync(req.StaffId, date, start, end))
            throw new BusinessException(409, "Ca này bị trùng với ca đã có của nhân viên");

        var added = await _dao.AddAsync(new WorkShift
        {
            StaffId = req.StaffId,
            WorkDate = date,
            StartTime = start,
            EndTime = end
        });
        return ToResponse((await _dao.GetByIdAsync(added.Id))!);
    }

    public Task<bool> DeleteAsync(int id) => _dao.DeleteAsync(id);
}