var builder = WebApplication.CreateBuilder(args);

// Itraukti kontrolerius
builder.Services.AddControllers();

// Leisti Angular kreiptis i severi (Cors)
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAngular", policy =>
    {
        policy.WithOrigins("http://localhost:4200") // Angular adresas
            .AllowAnyMethod()
            .AllowAnyHeader();
    });
});

var app = builder.Build();

// Naudojamas CORS pries UseAuthorization
app.UseCors("AllowAngular");

app.UseAuthorization();

// Susieti kontrolerius
app.MapControllers();

app.Run();