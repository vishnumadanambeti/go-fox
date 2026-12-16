# CRM Integration Validation Report

| Integration family | Source evidence | Live validation |
|---|---|---|
| Gmail / Google OAuth | OAuth routes, Gmail service, sync/send paths | Not run; credentials and provider account unavailable |
| Microsoft 365 | Provider/account implementation paths | Not run; credentials unavailable |
| Twilio / SMS / telephony | Integration and call routes | Not run; credentials unavailable |
| WhatsApp | Provider catalog/configuration paths | Not run; credentials unavailable |
| AI providers | Provider resolution and chat routes | Not run; provider key unavailable |
| Payments | Subscription/billing data and UI paths | Not run; no payment sandbox configuration verified |
| Webhooks | Provider webhook routes and integration settings | Not run against external senders |

No integration is marked live-functional based on UI appearance or source code alone. Provider credentials, redirect allowlists, scopes, signatures, token refresh, and synchronization remain environment-dependent verification tasks.
