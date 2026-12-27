using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AunjaiOS.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/maps")]
public class MapsController : ControllerBase
{
    // One client shared by all requests. Auto-redirect is off so we can check each address ourselves.
    private static readonly HttpClient Http = new(new SocketsHttpHandler
    {
        AllowAutoRedirect = false,
        PooledConnectionLifetime = TimeSpan.FromMinutes(5)
    })
    { Timeout = TimeSpan.FromSeconds(5) };

    /// <summary>Turns a Google Maps short link into the long link it redirects to.</summary>
    [HttpGet("resolve")]
    public async Task<IActionResult> Resolve([FromQuery] string url, CancellationToken ct)
    {
        // Only Google short links: otherwise anyone signed in could make our server visit any address.
        if (!Uri.TryCreate(url, UriKind.Absolute, out var current) || !IsShortLink(current))
            return Problem("Only Google Maps short links are allowed.", statusCode: 400);

        try
        {
            for (var hop = 0; hop < 3; hop++)
            {
                // Headers are enough: the long link is in the Location header.
                using var response = await Http.GetAsync(current, HttpCompletionOption.ResponseHeadersRead, ct);
                if (response.Headers.Location is not { } location) break;

                current = new Uri(current, location);
                if (IsGoogleMaps(current)) return Ok(new { url = current.AbsoluteUri });
                if (!IsShortLink(current)) break;
            }
        }
        catch (Exception e) when (e is HttpRequestException or TaskCanceledException)
        {
            // No internet or Google is too slow: fall through to the error below.
        }

        return Problem("Could not open this Google Maps link.", statusCode: 502);
    }

    private static bool IsShortLink(Uri u) => u.Scheme == Uri.UriSchemeHttps &&
        (u.Host == "maps.app.goo.gl" || (u.Host == "goo.gl" && u.AbsolutePath.StartsWith("/maps/")));

    private static bool IsGoogleMaps(Uri u) => u.Scheme == Uri.UriSchemeHttps &&
        u.Host is "www.google.com" or "google.com" or "maps.google.com" or "www.google.co.th" or "maps.google.co.th";
}