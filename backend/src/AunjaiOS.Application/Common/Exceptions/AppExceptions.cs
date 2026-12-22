namespace AunjaiOS.Application.Common.Exceptions;

/// Base class: "an expected, user-facing failure". The API layer maps each subtype to an HTTP status.
public abstract class AppException : Exception
{
    protected AppException(string message) : base(message) { }
}

public class BadRequestException : AppException { public BadRequestException(string message) : base(message) { } }   // 400
public class UnauthorizedException : AppException { public UnauthorizedException(string message) : base(message) { } } // 401
public class ForbiddenException : AppException { public ForbiddenException(string message) : base(message) { } }       // 403
public class NotFoundException : AppException { public NotFoundException(string message) : base(message) { } }         // 404
public class ConflictException : AppException { public ConflictException(string message) : base(message) { } }         // 409