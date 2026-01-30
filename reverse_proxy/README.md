# 1. Run as Administrator to set up dev certificates
cd c:\Projects\Vericard\reverse_proxy
.\setup-dev-certs.ps1

# 2. Start the reverse proxy
dotnet run

# 3. Access https://localhost:443 (forwards to Next.js on port 3000)