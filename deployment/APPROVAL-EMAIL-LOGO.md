# Approval email logo verification

The public PNG is reachable from this investigation environment. That alone does not prove an email recipient can render it. Approval emails use a PNG CID attachment so recipient access to the public image host is unnecessary when inline preparation succeeds.

## Upgrade the relay actually used by the portal

The configured tunnel currently points to a Windows middleware on port 3008. Upgrading the Quality/Production web application alone does not upgrade that separate middleware.

1. In the directory from which the active Windows middleware runs, replace `server.js` and `mail-attachments.js` with the matching files from the root `middleware/` folder of this release. Preserve `.env`, `systems.json`, port settings and credentials. Keep the existing `smtp-resolve.js`.
2. Stop and restart that middleware using its existing service manager, or stop its foreground process and run `npm start` again in the same directory. Do not start a second process on the same port. Keep ngrok pointed at the current port.
3. From PowerShell check:

   ```powershell
   Invoke-RestMethod http://localhost:3008/health
   ```

   It must include `mailInlineImages: true` and `mailRelease: inline-png-ack-v1`. Check the same fields through the configured ngrok address with the `ngrok-skip-browser-warning: 1` header. If missing, the tunnel still reaches a different/older process. Version `1.1.0` alone is not sufficient.

For server-hosted Quality, replace the matching files from `deployment/Quality/middleware/` in `/apps/webapplications/NFA_Approval/Quality/middleware`, preserving configuration, then run:

```bash
pm2 restart enfa-quality-middleware
curl -s http://127.0.0.1:3005/health
```

For server-hosted Production use `deployment/Production/middleware/`, `/apps/webapplications/NFA_Approval/Production/middleware`, `pm2 restart enfa-production-middleware`, and port 3015. Upgrade only the relay that the portal actually uses.

## Deploy the matching web release

Deploy a complete rebuilt web release containing `src/lib/workflow-mail.server.ts` and `src/lib/workflow-email-image.server.ts` plus the existing logo pointer. No database migration is needed. Use the established environment deployment script; for Quality source deployments:

```bash
cd /apps/webapplications/NFA_Approval/Quality
SKIP_MIGRATIONS=1 ./scripts/deploy-quality.sh
```

## Verify a new email

Use the next normal authorized approval, or an explicitly authorized test notification. Do not resend previously accepted emails or modify settled applications.

- `logo:inline` means the portal prepared a matching CID PNG; it is not proof of relay forwarding.
- `logo-relay:acknowledged` means the upgraded relay passed the same CID and byte count to SMTP and SMTP accepted the message. It is not proof of recipient rendering.
- `logo-relay:unverified` means the relay response lacks a matching acknowledgement. Email sending remains intact; check the active release rather than resending.
- `logo:fallback,logo-error:...` means inline preparation failed; the existing public-image fallback is retained.

The relay logs the forwarded image count and decoded byte count, not the image content. Its authenticated send response also includes the CID. If a newly delivered email still has a broken logo after an acknowledged inline send, inspect its message source or mail-gateway evidence to determine whether the inline MIME part was removed or the client blocked it. An optional `.eml` export can establish that; a screenshot cannot. Existing received emails do not change.

## Scope audit

- Pending and final approval: the same approval handler, generator and image preparation path; forwarding checked in direct SMTP and generic, Quality and Production relays.
- Rejection, send-back and clarification: use the shared transport without approval-logo attachments; left unchanged and regression-tested.
- Email Configuration test, password reset and welcome emails: use the shared transport without this approval header; their code was checked and left unchanged.
- No scheduled job or database function performs approval-logo forwarding; the approval handler awaits the existing notification helper. Historical email logs and received emails are not rewritten.
