namespace BookingSystem.DTO;

public class StaffSlots
{
    public int StaffId { get; set; }
    public string StaffName { get; set; } = string.Empty;
    public List<string> Slots { get; set; } = new();
}

public class AvailabilityResponse
{
    public string Date { get; set; } = string.Empty;
    public ServiceResponse Service { get; set; } = new();
    public List<StaffSlots> Staff { get; set; } = new();
}