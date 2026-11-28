using BookingSystem.DAO;
using BookingSystem.DAO.Models;
using BookingSystem.DTO;

namespace BookingSystem.BUS;

public class StaffBUS
{
    private readonly StaffDAO _dao;

    public StaffBUS(StaffDAO dao) => _dao = dao;

    private static StaffResponse ToResponse(Staff s) => new()
    {
        Id = s.Id,
        FullName = s.FullName,
        Phone = s.Phone
    };

    private static ServiceResponse ToResponse(Service s) => new()
    {
        Id = s.Id,
        Name = s.Name,
        Price = s.Price,
        DurationMinutes = s.DurationMinutes
    };

    public async Task<List<StaffResponse>> GetAllAsync() =>
        (await _dao.GetAllAsync()).Select(ToResponse).ToList();

    public async Task<StaffResponse?> GetByIdAsync(int id)
    {
        var staff = await _dao.GetByIdAsync(id);
        return staff == null ? null : ToResponse(staff);
    }

    public async Task<StaffResponse> CreateAsync(StaffRequest req)
    {
        var staff = new Staff
        {
            FullName = req.FullName.Trim(),
            Phone = req.Phone?.Trim(),
            Active = true
        };
        return ToResponse(await _dao.AddAsync(staff));
    }

    public async Task<StaffResponse?> UpdateAsync(int id, StaffRequest req)
    {
        var staff = await _dao.GetByIdAsync(id);
        if (staff == null) return null;
        staff.FullName = req.FullName.Trim();
        staff.Phone = req.Phone?.Trim();
        return ToResponse(await _dao.UpdateAsync(staff));
    }

    public Task<bool> DeleteAsync(int id) => _dao.DeleteAsync(id);

    public async Task<List<ServiceResponse>> GetServicesAsync(int staffId)
    {
        if (await _dao.GetByIdAsync(staffId) == null)
            throw new BusinessException(404, "Không tìm thấy nhân viên");
        return (await _dao.GetServicesAsync(staffId)).Select(ToResponse).ToList();
    }

    public async Task<List<ServiceResponse>> AssignServicesAsync(int staffId, AssignServicesRequest req)
    {
        if (await _dao.GetByIdAsync(staffId) == null)
            throw new BusinessException(404, "Không tìm thấy nhân viên");

        var ids = req.ServiceIds.Distinct().ToList();
        var services = await _dao.GetActiveServicesByIdsAsync(ids);
        if (services.Count != ids.Count)
        {
            var missing = ids.Except(services.Select(s => s.Id));
            throw new BusinessException(400, $"Dịch vụ không tồn tại: {string.Join(", ", missing)}");
        }

        await _dao.ReplaceServicesAsync(staffId, services);
        return services.Select(ToResponse).ToList();
    }
}