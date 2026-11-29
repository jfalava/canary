# Canary

A Cloudflare Worker that turns authenticated alert requests into email. A caller sends `POST /v1/alerts` with a bearer token, and the Worker looks up that token's delivery policy in KV and sends the alert through Cloudflare Email. `GET /health` reports liveness and `GET /example` shows a policy and a request.

The Alchemy stack is `AlertEmail` at stage `prod`. `canary.deploy.json` holds the Worker name and domain; copy it from `canary.deploy.example.json`. `.env.example` explains how credential policies are stored in KV.
