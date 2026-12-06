# Canary

Agnostic email alerts

## About

A Cloudflare Worker that turns authenticated alert requests into email. A caller sends `POST /v1/alerts` with a bearer token, and the Worker looks up that token's delivery policy in KV and sends the alert through Cloudflare Email. `GET /health` reports liveness and `GET /example` shows a policy and a request.

## Deployments

The Alchemy stack is `AlertEmail` at stage `prod`. `canary.deploy.json` holds the Worker name and domain; copy it from `canary.deploy.example.json`. `.env.example` explains how credential policies are stored in KV.

The Worker's custom domain is optional: leave `domain` out to leave any custom domain unmanaged, or set it to `null` to detach one.

The Worker is always reachable on `workers.dev`. Sending still needs a domain: each policy's `sender` must be on a zone that uses Cloudflare DNS and is onboarded to [Email Sending](https://developers.cloudflare.com/email-service/configuration/domains/) in the same account, or the send fails and the Worker answers `502`. That zone need not be the Worker's domain.

On the Workers Free plan, recipients must also be [verified destination addresses](https://developers.cloudflare.com/email-service/configuration/destination-addresses/).
