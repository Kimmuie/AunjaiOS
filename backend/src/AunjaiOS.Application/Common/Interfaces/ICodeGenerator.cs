namespace AunjaiOS.Application.Common.Interfaces;

public enum CodeKind { Customer }   // Job numbers etc. get added here later

public interface ICodeGenerator
{
    Task<string> NextAsync(CodeKind kind, CancellationToken ct);   // "CUS-00001"
}