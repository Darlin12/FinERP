using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDbContext<FinDb>(options => options.UseSqlite("Data Source=finerp-demo.db"));
builder.Services.AddIdentityCore<IdentityUser>(options =>
{
    options.User.RequireUniqueEmail = true;
    options.Lockout.MaxFailedAccessAttempts = 5;
    options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(5);
}).AddEntityFrameworkStores<FinDb>().AddSignInManager();
builder.Services.AddAuthentication(IdentityConstants.ApplicationScheme).AddIdentityCookies();
builder.Services.ConfigureApplicationCookie(options =>
{
    options.Cookie.Name = "FinERP.Demo";
    options.Cookie.HttpOnly = true;
    options.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
    options.Cookie.SameSite = SameSiteMode.Lax;
    options.ExpireTimeSpan = TimeSpan.FromMinutes(30);
    options.SlidingExpiration = false;
    options.Events.OnRedirectToLogin = ctx => { ctx.Response.StatusCode = 401; return Task.CompletedTask; };
    options.Events.OnRedirectToAccessDenied = ctx => { ctx.Response.StatusCode = 403; return Task.CompletedTask; };
});
builder.Services.AddAntiforgery(options => options.HeaderName = "X-CSRF-TOKEN");
builder.Services.AddAuthorization();
var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    await scope.ServiceProvider.GetRequiredService<FinDb>().Database.EnsureCreatedAsync();
    var users = scope.ServiceProvider.GetRequiredService<UserManager<IdentityUser>>();
    const string demoEmail = "demo@finerp.example";
    if (await users.FindByEmailAsync(demoEmail) is null)
    {
        var created = await users.CreateAsync(new IdentityUser { UserName = demoEmail, Email = demoEmail }, "FinERP-Demo24");
        if (!created.Succeeded) throw new InvalidOperationException("No se pudo crear la cuenta de demostración.");
    }
}

app.UseDefaultFiles();
app.UseStaticFiles();
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/api/acceso/token", (HttpContext context, IAntiforgery forgery) =>
    Results.Ok(new { token = forgery.GetAndStoreTokens(context).RequestToken }));
app.MapPost("/api/acceso", async Task<IResult> (LoginInput input, HttpContext context, IAntiforgery forgery, SignInManager<IdentityUser> signIn) =>
{
    if (!await forgery.IsRequestValidAsync(context)) return Results.BadRequest();
    if (string.IsNullOrWhiteSpace(input.Email) || string.IsNullOrEmpty(input.Password)) return Results.BadRequest();
    var result = await signIn.PasswordSignInAsync(input.Email.Trim(), input.Password, isPersistent: false, lockoutOnFailure: true);
    return result.Succeeded ? Results.NoContent() : Results.Unauthorized();
});
app.MapPost("/api/salir", async Task<IResult> (HttpContext context, IAntiforgery forgery, SignInManager<IdentityUser> signIn) =>
{
    if (!await forgery.IsRequestValidAsync(context)) return Results.BadRequest();
    await signIn.SignOutAsync();
    return Results.NoContent();
}).RequireAuthorization();

app.MapGet("/api/panel", () => Results.Ok(new
{
    movimientos = new[]
    {
        new[] { "12 dic. 2026", "Cobro de factura", "Banco operativo", "+ RD$ 48,000" },
        new[] { "11 dic. 2026", "Pago a proveedor", "Banco operativo", "− RD$ 23,400" },
        new[] { "10 dic. 2026", "Cobro de factura", "Caja general", "+ RD$ 15,600" }
    },
    presupuestos = new[]
    {
        new[] { "Operaciones", "RD$ 240,000", "RD$ 160,000", "RD$ 80,000" },
        new[] { "Administración", "RD$ 120,000", "RD$ 72,000", "RD$ 48,000" }
    },
    reportes = new[]
    {
        new[] { "Flujo de caja", "Diciembre 2026", "Preliminar" },
        new[] { "Ejecución de presupuesto", "Diciembre 2026", "Preliminar" }
    }
})).RequireAuthorization();

app.Run();
record LoginInput(string? Email, string? Password);
sealed class FinDb(DbContextOptions<FinDb> options) : IdentityDbContext(options);
