namespace BookingSystem.DTO;

public class StatsSummary
{
    public int TotalBookings { get; set; }   // số lượt đặt (không tính lịch đã hủy)
    public int Completed { get; set; }       // số lượt đã hoàn thành
    public int Cancelled { get; set; }       // số lượt đã hủy
    public decimal Revenue { get; set; }     // doanh thu (chỉ tính lịch đã hoàn thành)
}

public class StatsItem
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public int Bookings { get; set; }
    public decimal Revenue { get; set; }
}

public class StatsDay
{
    public string Date { get; set; } = string.Empty;
    public int Bookings { get; set; }
    public decimal Revenue { get; set; }
}

public class StatsResponse
{
    public string? From { get; set; }
    public string? To { get; set; }
    public StatsSummary Summary { get; set; } = new();
    public List<StatsItem> ByService { get; set; } = new();
    public List<StatsItem> ByStaff { get; set; } = new();
    public List<StatsDay> ByDay { get; set; } = new();
}