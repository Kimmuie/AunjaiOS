namespace AunjaiOS.Application.Teams;

// ---- Responses (one TeamDto = one team card in your Figma) ----
public record TeamMemberDto(Guid Id, Guid UserId, string FullName, string Phone, string? AvatarUrl,
                            MemberRole MemberRole, MemberStatus Status, decimal CommissionPct);

public record TeamEquipmentDto(Guid EquipmentItemId, string Name, EquipmentStatus Status);

public record TeamDto(Guid Id, string TeamName, string? VehicleUsed,
                      IReadOnlyList<TeamMemberDto> Members, IReadOnlyList<TeamEquipmentDto> Equipment);

// ---- Requests ----
public record TeamRequest(string TeamName, string? VehicleUsed);
public record AddMemberRequest(Guid UserId, MemberRole MemberRole, decimal? CommissionPct);
public record UpdateMemberRequest(MemberRole MemberRole, MemberStatus Status);
public record SetCommissionRequest(decimal CommissionPct);
public record SetEquipmentStatusRequest(EquipmentStatus Status);