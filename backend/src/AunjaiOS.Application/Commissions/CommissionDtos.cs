namespace AunjaiOS.Application.Commissions;

// ---- Responses (one card on the page = one ExpenseCardDto or TeamCardDto) ----
public record ExpenseRowDto(Guid UserId, string UserName, string Name, decimal Amount);
public record ExpenseCardDto(bool Approved, decimal Total, IReadOnlyList<ExpenseRowDto> Rows);

/// Pct = this person's part of the card (0 = on none of its rows). Amount = everything they get.
public record ShareDto(Guid UserId, string Name, decimal Pct, decimal Amount);
public record CrewDto(Guid UserId, string Name);

public record CommissionItemDto(ServiceTierType ItemType, AcType? AcType, int? Btu, int Qty);
public record CommissionJobDto(Guid JobId, string? JobNumber, string CustomerName, string? PlaceName,
                               IReadOnlyList<CommissionItemDto> Items, decimal Commission, IReadOnlyList<CrewDto> Crew);

/// The คอมฯ เพิ่มเติม row: an amount and who shares it.
public record ExtraDto(decimal Amount, IReadOnlyList<CrewDto> Crew);

public record TeamCardDto(Guid TeamId, string TeamName, bool Approved, decimal JobsTotal, ExtraDto Extra,
                          IReadOnlyList<ShareDto> Shares, IReadOnlyList<CommissionJobDto> Jobs);

public record CommissionDayDto(DateOnly Date, IReadOnlyList<ExpenseCardDto> Expenses, IReadOnlyList<TeamCardDto> Teams);

// ---- Requests ----
/// Amount null = keep the amount as it is (only the technicians changed).
public record EditCommissionRequest(decimal? Amount, List<Guid> UserIds);
public record EditExpenseRequest(Guid UserId, string Name, decimal Amount);

// "Expected" is the total on the user's screen: if it changed meanwhile, nothing is paid.
public record ApproveTeamRequest(decimal ExpectedTotal);
public record ApproveExpensesRequest(decimal ExpectedTotal);