using System.Diagnostics;
using System.Security.Cryptography.X509Certificates;
using DotNetEnv;
using Yarp.ReverseProxy.Configuration;

// Load environment variables from .env file
Env.Load();

// Read configuration from environment
var port = int.TryParse(Environment.GetEnvironmentVariable("PORT"), out var p) ? p : 443;
var frontendUrl = Environment.GetEnvironmentVariable("FRONTEND_URL") ?? "http://localhost:3000";
var certThumbprint = Environment.GetEnvironmentVariable("CERT_THUMBPRINT");
var certPath = Environment.GetEnvironmentVariable("CERT_PATH");
var certPassword = Environment.GetEnvironmentVariable("CERT_PASSWORD");

var builder = WebApplication.CreateBuilder(args);

// Configure Kestrel to listen on the specified port with HTTPS
builder.WebHost.ConfigureKestrel(serverOptions =>
{
    serverOptions.ListenAnyIP(port, listenOptions =>
    {
        var certificate = LoadCertificateWithAutoSetup(certThumbprint, certPath, certPassword);
        listenOptions.UseHttps(certificate);
    });
});

// Configure YARP reverse proxy programmatically
builder.Services.AddReverseProxy()
    .LoadFromMemory(
        routes: new[]
        {
            new RouteConfig
            {
                RouteId = "frontend-route",
                ClusterId = "frontend-cluster",
                Match = new RouteMatch
                {
                    Path = "{**catch-all}"
                }
            }
        },
        clusters: new[]
        {
            new ClusterConfig
            {
                ClusterId = "frontend-cluster",
                Destinations = new Dictionary<string, DestinationConfig>
                {
                    { "frontend", new DestinationConfig { Address = frontendUrl } }
                }
            }
        });

var app = builder.Build();

// Map the reverse proxy middleware - this handles all incoming requests
app.MapReverseProxy();

Console.WriteLine($"Reverse proxy starting on https://0.0.0.0:{port}");
Console.WriteLine($"Forwarding traffic to: {frontendUrl}");

app.Run();

/// <summary>
/// Attempts to load the certificate, and if it fails, runs setup-dev-certs.ps1 and retries.
/// </summary>
static X509Certificate2 LoadCertificateWithAutoSetup(string? thumbprint, string? certPath, string? certPassword)
{
    try
    {
        return LoadCertificate(thumbprint, certPath, certPassword);
    }
    catch (Exception ex)
    {
        Console.WriteLine($"\n[!] Certificate loading failed: {ex.Message}");
        Console.WriteLine("[*] Attempting to run setup-dev-certs.ps1 automatically...\n");
        
        if (!RunSetupScript())
        {
            throw new InvalidOperationException(
                "Automatic certificate setup failed. Please run setup-dev-certs.ps1 manually as Administrator.", ex);
        }
        
        // Reload environment variables after setup script updates .env
        Env.Load();
        var newThumbprint = Environment.GetEnvironmentVariable("CERT_THUMBPRINT");
        var newCertPath = Environment.GetEnvironmentVariable("CERT_PATH");
        var newCertPassword = Environment.GetEnvironmentVariable("CERT_PASSWORD");
        
        Console.WriteLine("[*] Retrying certificate load after setup...\n");
        return LoadCertificate(newThumbprint, newCertPath, newCertPassword);
    }
}

/// <summary>
/// Runs the setup-dev-certs.ps1 script to generate and configure development certificates.
/// </summary>
static bool RunSetupScript()
{
    var scriptPath = Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "setup-dev-certs.ps1");
    
    // Try to find the script relative to the project directory
    if (!File.Exists(scriptPath))
    {
        scriptPath = Path.Combine(Directory.GetCurrentDirectory(), "setup-dev-certs.ps1");
    }
    
    if (!File.Exists(scriptPath))
    {
        Console.WriteLine($"[X] Setup script not found. Searched locations:");
        Console.WriteLine($"    - {Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "setup-dev-certs.ps1")}");
        Console.WriteLine($"    - {Path.Combine(Directory.GetCurrentDirectory(), "setup-dev-certs.ps1")}");
        return false;
    }
    
    Console.WriteLine($"[*] Running setup script: {scriptPath}");
    Console.WriteLine("[!] Note: This requires Administrator privileges for certificate trust operations.\n");
    
    try
    {
        var startInfo = new ProcessStartInfo
        {
            FileName = "powershell.exe",
            Arguments = $"-ExecutionPolicy Bypass -File \"{scriptPath}\"",
            UseShellExecute = true,
            Verb = "runas" // Request elevation (Run as Administrator)
        };
        
        using var process = Process.Start(startInfo);
        if (process == null)
        {
            Console.WriteLine("[X] Failed to start setup script process.");
            return false;
        }
        
        process.WaitForExit();
        
        if (process.ExitCode != 0)
        {
            Console.WriteLine($"[X] Setup script exited with code: {process.ExitCode}");
            return false;
        }
        
        Console.WriteLine("\n[✓] Setup script completed successfully.");
        return true;
    }
    catch (System.ComponentModel.Win32Exception ex) when (ex.NativeErrorCode == 1223)
    {
        // User cancelled the UAC prompt
        Console.WriteLine("[X] Setup cancelled: Administrator privileges are required.");
        return false;
    }
    catch (Exception ex)
    {
        Console.WriteLine($"[X] Failed to run setup script: {ex.Message}");
        return false;
    }
}

/// <summary>
/// Loads the SSL certificate from Windows Certificate Store (via thumbprint) or from a file (via path/password).
/// Thumbprint takes priority if both are configured.
/// </summary>
static X509Certificate2 LoadCertificate(string? thumbprint, string? certPath, string? certPassword)
{
    // Priority 1: Load from Windows Certificate Store using thumbprint
    if (!string.IsNullOrWhiteSpace(thumbprint))
    {
        Console.WriteLine($"Loading certificate from Windows Certificate Store (Thumbprint: {thumbprint[..8]}...)");
        
        using var store = new X509Store(StoreName.My, StoreLocation.CurrentUser);
        store.Open(OpenFlags.ReadOnly);
        
        var certificates = store.Certificates.Find(
            X509FindType.FindByThumbprint, 
            thumbprint, 
            validOnly: false);
        
        if (certificates.Count == 0)
        {
            throw new InvalidOperationException(
                $"Certificate with thumbprint '{thumbprint}' not found in CurrentUser\\My store.");
        }
        
        Console.WriteLine($"Certificate loaded: {certificates[0].Subject}");
        return certificates[0];
    }
    
    // Priority 2: Load from file using path and password
    if (!string.IsNullOrWhiteSpace(certPath))
    {
        var fullPath = Path.GetFullPath(certPath);
        Console.WriteLine($"Loading certificate from file: {fullPath}");
        
        if (!File.Exists(fullPath))
        {
            throw new FileNotFoundException($"Certificate file not found: {fullPath}");
        }
        
        var certificate = X509CertificateLoader.LoadPkcs12FromFile(fullPath, certPassword);
        Console.WriteLine($"Certificate loaded: {certificate.Subject}");
        return certificate;
    }
    
    // No certificate configuration provided
    throw new InvalidOperationException(
        "No certificate configured. Set either CERT_THUMBPRINT (for Windows Certificate Store) " +
        "or CERT_PATH/CERT_PASSWORD (for file-based certificate) in .env file.");
}
