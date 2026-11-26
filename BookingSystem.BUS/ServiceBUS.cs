using BookingSystem.DAO;
using BookingSystem.DAO.Models;
using BookingSystem.DTO;

namespace BookingSystem.BUS;

public class ServiceBUS
{
    private readonly ServiceDAO _dao;

    public ServiceBUS(ServiceDAO dao) => _dao = dao;

    private static ServiceResponse ToResponse(Service s) => new()
    {
        Id = s.Id,
        Name = s.Name,
        Price = s.Price,
        DurationMinutes = s.DurationMinutes
    };

    public async Task<List<ServiceResponse>> GetAllAsync() =>
        (await _dao.GetAllAsync()).Select(ToResponse).ToList();

    public async Task<ServiceResponse?> GetByIdAsync(int id)
    {
        var service = await _dao.GetByIdAsync(id);
        return service == null ? null : ToResponse(service);
    }

    public async Task<ServiceResponse> CreateAsync(ServiceRequest req)
    {
        var service = new Service
        {
            Name = req.Name.Trim(),
            Price = req.Price,
            DurationMinutes = req.DurationMinutes,
            Active = true
        };
        return ToResponse(await _dao.AddAsync(service));
    }

    public async Task<ServiceResponse?> UpdateAsync(int id, ServiceRequest req)
    {
        var service = await _dao.GetByIdAsync(id);
        if (service == null) return null;
        service.Name = req.Name.Trim();
        service.Price = req.Price;
        service.DurationMinutes = req.DurationMinutes;
        return ToResponse(await _dao.UpdateAsync(service));
    }

    public Task<bool> DeleteAsync(int id) => _dao.DeleteAsync(id);
}