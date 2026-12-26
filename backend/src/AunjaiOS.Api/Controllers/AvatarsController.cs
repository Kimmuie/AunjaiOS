using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AunjaiOS.Api.Controllers;

[ApiController]
[Route("api/avatars")]
public class AvatarsController : ControllerBase
{
    private const long MaxBytes = 2 * 1024 * 1024;
    private readonly string _folder;

    public AvatarsController(IWebHostEnvironment env) =>
        _folder = Path.Combine(env.ContentRootPath, "uploads", "avatars");

    [Authorize]
    [HttpPost]
    public async Task<IActionResult> Upload(IFormFile file, CancellationToken ct)
    {
        if (file.Length is 0 or > MaxBytes) return Problem("Image must be 2 MB or smaller.", statusCode: 400);

        // Check the file's first bytes: the name and content type can be faked.
        var head = new byte[4];
        await using var input = file.OpenReadStream();
        var read = await input.ReadAtLeastAsync(head, 4, throwOnEndOfStream: false, ct);
        var extension = read < 4 ? null
            : head is [0xFF, 0xD8, 0xFF, _] ? ".jpg"
            : head is [0x89, 0x50, 0x4E, 0x47] ? ".png"
            : null;
        if (extension is null) return Problem("Only JPG or PNG images are allowed.", statusCode: 400);

        Directory.CreateDirectory(_folder);
        var name = $"{Guid.NewGuid():N}{extension}";   // never use the uploaded file name
        input.Position = 0;
        await using var output = System.IO.File.Create(Path.Combine(_folder, name));
        await input.CopyToAsync(output, ct);

        return Ok(new { url = $"/api/avatars/{name}" });
    }

    [AllowAnonymous]   // <img> tags cannot send a login token; the random name is hard to guess
    [HttpGet("{name}")]
    public IActionResult Get(string name)
    {
        var path = Path.Combine(_folder, Path.GetFileName(name));
        if (!System.IO.File.Exists(path)) return NotFound();
        return PhysicalFile(path, path.EndsWith(".png") ? "image/png" : "image/jpeg");
    }
}
