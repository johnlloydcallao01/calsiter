# Local web-admin Cloudflare Tunnel

The local `cms-local` tunnel also routes `admin-dev.yourdomain.com` to the
web-admin development server at `http://127.0.0.1:3002`. This reuses the
existing locally managed tunnel; it does not require a separate tunnel,
Zero Trust team, or Cloudflare Access application.

The `cms-local` config at
`C:\Users\User\cloudflared-calsiter\config.yml` must contain this ingress before
its final `http_status:404` fallback:

```yaml
- hostname: admin-dev.yourdomain.com
  service: http://127.0.0.1:3002
```

The Cloudflare DNS route is already configured for `admin-dev` on `cms-local`.
Cloudflare's [locally-managed tunnel guide](https://developers.cloudflare.com/tunnel/features/locally-managed-tunnels/create-local-tunnel/)
documents the equivalent `cloudflared tunnel route dns` command, which creates
a CNAME to the tunnel's `<UUID>.cfargotunnel.com` hostname.

## Run locally on Windows

From `apps\web-admin`, start web-admin:

```powershell
pnpm run dev
```

In another PowerShell window, start the same existing connector used by CMS:

```powershell
& 'C:\Program Files (x86)\cloudflared\cloudflared.exe' tunnel --config 'C:\Users\User\cloudflared-calsiter\config.yml' run 'cms-local'
```

The config contains the tunnel ID, credentials file, and both CMS and web-admin
ingress rules. Keep both processes running while using the public URL.

## CMS browser requests

The CMS must allow the tunneled admin origin for browser-side CMS operations
such as post editing and media uploads. Add this to the CMS host's private
environment file and restart the CMS service:

```dotenv
CALSITER_ADMIN_DEV_TUNNEL_URL=https://admin-dev.yourdomain.com
```

This does not replace `CALSITER_ADMIN_LOCAL_URL`; local development at
`http://localhost:3002` remains allowed as before.

## Verify

- Check `http://127.0.0.1:3002/signin` locally.
- Open `https://admin-dev.yourdomain.com/signin`.

The hostname is publicly reachable through Cloudflare and is protected by the
web-admin sign-in, not Cloudflare Access. The tunnel only routes traffic while
the local web-admin and connector processes are running.
