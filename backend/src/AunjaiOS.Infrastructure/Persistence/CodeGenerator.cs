using AunjaiOS.Application.Common.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace AunjaiOS.Infrastructure.Persistence;

public class CodeGenerator : ICodeGenerator
{
    // To add a new kind of code: 1) a CodeKind value, 2) a sequence in ApplicationDbContext, 3) one line here.
    // The SQL is a constant (never built from user input), so there is no injection risk.
    private static readonly Dictionary<CodeKind, (string Sql, string Prefix, int Digits)> Rules = new()
    {
        [CodeKind.Customer] = ("SELECT nextval('customer_code_seq') AS \"Value\"", "CUS-", 5)
    };

    private readonly ApplicationDbContext _db;

    public CodeGenerator(ApplicationDbContext db) => _db = db;

    public async Task<string> NextAsync(CodeKind kind, CancellationToken ct)
    {
        var rule = Rules[kind];
        // nextval() is atomic in PostgreSQL: two requests at the same moment get different numbers.
        var next = await _db.Database.SqlQueryRaw<long>(rule.Sql).SingleAsync(ct);
        return rule.Prefix + next.ToString($"D{rule.Digits}");   // 1 -> "CUS-00001"
    }
}