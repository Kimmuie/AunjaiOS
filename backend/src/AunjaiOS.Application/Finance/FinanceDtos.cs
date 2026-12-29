namespace AunjaiOS.Application.Finance;

/// Where a row comes from. Only Manual rows can be edited here.
public enum FinanceSource { Manual, Job, Commission, Monthly }

/// Amount: above 0 = income (รายรับ), below 0 = expense (รายจ่าย).
public record FinanceRowDto(
    string Key, Guid? Id, DateOnly Date, FinanceSource Source, string Title, string? Note,
    string CategoryName, Guid? CategoryId, Guid? ItemId, decimal Amount);

public record FinanceRequest(Guid CategoryId, Guid ItemId, string? Note, decimal Amount, DateOnly Date);
public record ServiceIncomeDto(string Name, int Count, decimal Amount);