using System;
using System.Collections.Generic;

namespace BookingSystem.DAO.Models;

public partial class Service
{
    public int Id { get; set; }

    public string Name { get; set; } = null!;

    public decimal Price { get; set; }

    public int DurationMinutes { get; set; }

    public bool? Active { get; set; }

    public virtual ICollection<Booking> Bookings { get; set; } = new List<Booking>();

    public virtual ICollection<Staff> Staff { get; set; } = new List<Staff>();
}
