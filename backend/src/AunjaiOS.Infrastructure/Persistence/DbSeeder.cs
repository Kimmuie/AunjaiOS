using AunjaiOS.Domain.Entities;
using AunjaiOS.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using AunjaiOS.Application.Common.Interfaces;
using Microsoft.Extensions.Configuration;

namespace AunjaiOS.Infrastructure.Persistence;

public static class DbSeeder
{
    public static async Task SeedAsync(ApplicationDbContext db, IPasswordService passwords, IConfiguration config)
    {
        await SeedOwnerAsync(db, passwords, config);
        await SeedEquipmentAsync(db);
        await SeedPricingAsync(db);
    }

    private static async Task SeedOwnerAsync(ApplicationDbContext db, IPasswordService passwords, IConfiguration config)
    {
        if (await db.Users.AnyAsync(u => u.Role == UserRole.Owner)) return;

        var email = config["Seed:OwnerEmail"];
        var password = config["Seed:OwnerPassword"];
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password)) return;   // not configured: skip

        db.Users.Add(new User
        {
            FullName = config["Seed:OwnerName"] ?? "Owner",
            Email = email.Trim().ToLowerInvariant(),
            Phone = config["Seed:OwnerPhone"] ?? "0000000000",
            Role = UserRole.Owner,
            PasswordHash = passwords.Hash(password)
        });
        await db.SaveChangesAsync();
    }

    private static async Task SeedEquipmentAsync(ApplicationDbContext db)
    {
        if (await db.EquipmentItems.AnyAsync()) return;

        var names = new[]
        {
            "น้ำยา R32", "น้ำยา R410A", "เครื่องฉีดน้ำแรงดันสูง",
            "เกจวัดแรงดันดิจิทัล & แคลมป์มิเตอร์", "ปั๊มแวคคั่มสุญญากาศ",
            "ผ้าใบคลุมล้างแอร์ & ถังรองน้ำ", "ท่อน้ำทิ้ง / ข้อต่อสำรอง"
        };
        db.EquipmentItems.AddRange(names.Select(n => new EquipmentItem { Name = n }));
        await db.SaveChangesAsync();
    }

    private static async Task SeedPricingAsync(ApplicationDbContext db)
    {
        if (await db.Services.AnyAsync()) return;

        // The three bottom-row rules of your pricing table, per column:
        // commission type/value, warranty months, re-service interval months
        var rules = new Dictionary<ServiceTierType, (CommissionType Type, decimal Value, int? Warranty, int? Schedule)>
        {
            [ServiceTierType.Normal]    = (CommissionType.Percent, 10, 1, 6),
            [ServiceTierType.Special]   = (CommissionType.Percent, 10, 1, 6),
            [ServiceTierType.CoilHang]  = (CommissionType.Percent, 10, 1, 6),
            [ServiceTierType.MajorWash] = (CommissionType.Percent, 10, 3, 6),
            [ServiceTierType.Repair]    = (CommissionType.Fixed, 300, 1, null),
            [ServiceTierType.Uninstall] = (CommissionType.Percent, 10, null, null),
            [ServiceTierType.Install]   = (CommissionType.Percent, 10, 6, null),
            [ServiceTierType.Inspect]   = (CommissionType.Percent, 10, null, null),
        };

        void AddService(string code, string name, AcType ac, int? btuMin, int? btuMax,
            decimal normal, decimal? special, decimal? coil, decimal? major,
            decimal uninstall, decimal install, decimal inspect)
        {
            var service = new Service { Code = code, Name = name, AcType = ac, BtuMin = btuMin, BtuMax = btuMax };

            void Tier(ServiceTierType type, decimal? price, bool custom = false)
            {
                if (price is null && !custom) return;     // "-" in your table = not offered
                var r = rules[type];
                service.Tiers.Add(new ServiceTier
                {
                    TierType = type, Price = price, IsCustomPrice = custom,
                    CommissionType = r.Type, CommissionValue = r.Value,
                    WarrantyMonths = r.Warranty, ServiceScheduleMonths = r.Schedule
                });
            }

            Tier(ServiceTierType.Normal, normal);
            Tier(ServiceTierType.Special, special);
            Tier(ServiceTierType.CoilHang, coil);
            Tier(ServiceTierType.MajorWash, major);
            Tier(ServiceTierType.Repair, null, custom: true);   // "กำหนดเอง"
            Tier(ServiceTierType.Uninstall, uninstall);
            Tier(ServiceTierType.Install, install);
            Tier(ServiceTierType.Inspect, inspect);

            db.Services.Add(service);
        }

        //                                                       normal special coil major | uninstall install inspect
        AddService("WALL_9_15",  "แอร์ผนัง 9000-15000 BTU",  AcType.Wall, 9000, 15000,   500,  900, 1800, 2500,  500, 3000, 500);
        AddService("WALL_18_24", "แอร์ผนัง 18000-24000 BTU", AcType.Wall, 18000, 24000,  600, 1000, 1800, 2500,  800, 3500, 500);
        AddService("WALL_26_36", "แอร์ผนัง 26000-36000 BTU", AcType.Wall, 26000, 36000,  800, 1200, 1800, 2500, 1000, 4500, 500);

        AddService("CEIL_9_15",  "แอร์แขวน 9000-15000 BTU",  AcType.Ceiling, 9000, 15000,  1000, null, null, null,  800, 4000, 500);
        AddService("CEIL_18_24", "แอร์แขวน 18000-24000 BTU", AcType.Ceiling, 18000, 24000, 1200, null, null, null, 1200, 4500, 500);
        AddService("CEIL_26_36", "แอร์แขวน 26000-36000 BTU", AcType.Ceiling, 26000, 36000, 1400, null, null, null, 1500, 6000, 500);

        AddService("CONC_9_15",  "แอร์เปลือยฝังฝ้า 9000-15000 BTU",  AcType.Concealed, 9000, 15000,  1000, null, null, null,  800, 4500, 500);
        AddService("CONC_18_24", "แอร์เปลือยฝังฝ้า 18000-24000 BTU", AcType.Concealed, 18000, 24000, 1200, null, null, null, 1000, 5500, 500);
        AddService("CONC_26_36", "แอร์เปลือยฝังฝ้า 26000-36000 BTU", AcType.Concealed, 26000, 36000, 1400, null, null, null, 1200, 6500, 500);

        AddService("FOURWAY_ALL", "แอร์ 4 ทิศทาง ทุกขนาด BTU", AcType.FourWay, null, null, 1800, null, null, null, 1500, 7000, 500);

        await db.SaveChangesAsync();
    }
}