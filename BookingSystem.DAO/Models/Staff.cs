using System;
using System.Collections.Generic;

namespace BookingSystem.DAO.Models;

public partial class Staff
{
    public int Id { get; set; }

    public string FullName { get; set; } = null!;

    public string? Phone { get; set; }

    public bool? Active { get; set; }

    public virtual ICollection<Booking> Bookings { get; set; } = new List<Booking>();

    public virtual ICollection<WorkShift> WorkShifts { get; set; } = new List<WorkShift>();

    public virtual ICollection<Service> Services { get; set; } = new List<Service>();
}
