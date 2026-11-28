using System.ComponentModel.DataAnnotations;

namespace BookingSystem.DTO;

public class ShiftRequest
{
    [Range(1, int.MaxValue, ErrorMessage = "StaffId không hợp lệ")]
    public int StaffId { get; set; }

    [Required(ErrorMessage = "WorkDate là bắt buộc (yyyy-MM-dd)")]
    public string WorkDate { get; set; } = string.Empty;

    [Required(ErrorMessage = "StartTime là bắt buộc (HH:mm)")]
    public string StartTime { get; set; } = string.Empty;

    [Required(ErrorMessage = "EndTime là bắt buộc (HH:mm)")]
    public string EndTime { get; set; } = string.Empty;
}

public class ShiftResponse
{
    public int Id { get; set; }
    public int StaffId { get; set; }
    public string StaffName { get; set; } = string.Empty;
    public string WorkDate { get; set; } = string.Empty;
    public string StartTime { get; set; } = string.Empty;
    public string EndTime { get; set; } = string.Empty;
}