// CustomerPlace.cs
namespace AunjaiOS.Domain.Entities;

public class CustomerPlace : BaseEntity
{
    public Guid CustomerId { get; set; }
    public Customer Customer { get; set; } = null!;

    public string PlaceName { get; set; } = string.Empty;
    public string? GoogleMapsUrl { get; set; }
    public string? Label { get; set; }
    public decimal? Lat { get; set; }
    public decimal? Lng { get; set; }
    public bool IsDefault { get; set; }
}