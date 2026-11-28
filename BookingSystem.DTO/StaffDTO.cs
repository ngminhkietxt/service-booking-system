using System.ComponentModel.DataAnnotations;

namespace BookingSystem.DTO;

public class StaffRequest
{
    [Required(ErrorMessage = "Tên nhân viên là bắt buộc")]
    [StringLength(100)]
    public string FullName { get; set; } = string.Empty;

    [StringLength(20)]
    public string? Phone { get; set; }
}

public class StaffResponse
{
    public int Id { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string? Phone { get; set; }
}

// Danh sách dịch vụ mà nhân viên làm được
public class AssignServicesRequest
{
    [Required]
    public List<int> ServiceIds { get; set; } = new();
}