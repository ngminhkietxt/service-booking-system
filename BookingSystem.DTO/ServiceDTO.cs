using System.ComponentModel.DataAnnotations;

namespace BookingSystem.DTO;

// Dữ liệu client gửi lên khi thêm/sửa dịch vụ
public class ServiceRequest
{
    [Required(ErrorMessage = "Tên dịch vụ là bắt buộc")]
    [StringLength(100)]
    public string Name { get; set; } = string.Empty;

    [Range(0, 1_000_000_000, ErrorMessage = "Giá phải từ 0 trở lên")]
    public decimal Price { get; set; }

    [Range(1, 1440, ErrorMessage = "Thời lượng phải từ 1 đến 1440 phút")]
    public int DurationMinutes { get; set; }
}

// Dữ liệu server trả về
public class ServiceResponse
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public int DurationMinutes { get; set; }
}