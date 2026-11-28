using System.ComponentModel.DataAnnotations;

namespace BookingSystem.DTO;

public class BookingRequest
{
    [Required(ErrorMessage = "Tên khách hàng là bắt buộc")]
    [StringLength(100)]
    public string CustomerName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Số điện thoại là bắt buộc")]
    [StringLength(20)]
    public string CustomerPhone { get; set; } = string.Empty;

    [StringLength(100)]
    public string? CustomerEmail { get; set; }

    [Range(1, int.MaxValue, ErrorMessage = "StaffId không hợp lệ")]
    public int StaffId { get; set; }

    [Range(1, int.MaxValue, ErrorMessage = "ServiceId không hợp lệ")]
    public int ServiceId { get; set; }

    [Required(ErrorMessage = "Date là bắt buộc (yyyy-MM-dd)")]
    public string Date { get; set; } = string.Empty;

    [Required(ErrorMessage = "Time là bắt buộc (HH:mm)")]
    public string Time { get; set; } = string.Empty;

    public string? Note { get; set; }
}

public class BookingResponse
{
    public int Id { get; set; }
    public string Status { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public string? Note { get; set; }
    public string StartTime { get; set; } = string.Empty;
    public string EndTime { get; set; } = string.Empty;
    public string CustomerName { get; set; } = string.Empty;
    public string CustomerPhone { get; set; } = string.Empty;
    public int StaffId { get; set; }
    public string StaffName { get; set; } = string.Empty;
    public int ServiceId { get; set; }
    public string ServiceName { get; set; } = string.Empty;
}

public class RescheduleRequest
{
    [Required(ErrorMessage = "Date là bắt buộc (yyyy-MM-dd)")]
    public string Date { get; set; } = string.Empty;

    [Required(ErrorMessage = "Time là bắt buộc (HH:mm)")]
    public string Time { get; set; } = string.Empty;

    // Bỏ trống thì giữ nguyên nhân viên cũ
    public int? StaffId { get; set; }
}

public class StatusRequest
{
    [Required(ErrorMessage = "Status là bắt buộc")]
    public string Status { get; set; } = string.Empty;
}