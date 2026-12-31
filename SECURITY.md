# Security policy

## Reporting a vulnerability

Please report privately using GitHub's "Report a vulnerability" (Security tab), not a public issue. Include the affected version, steps to reproduce and the impact.

| Step                                         | Target                 |
| -------------------------------------------- | ---------------------- |
| We acknowledge your report                   | within 3 working days  |
| We assess it and agree a fix plan            | within 10 working days |
| We release a fix for critical or high issues | within 30 days         |

We credit reporters in the release notes unless you'd rather we didn't.

## Supported versions

| Version       | Supported |
| ------------- | --------- |
| 0.x (current) | Yes       |

Government deployments pin an exact version (`/v0.1.0/`). Security fixes ship as patch releases with new SRI hashes, and we notify deployers through the release notes.

## What the widget guarantees

- No `eval`, `new Function`, inline event handlers or HTML-string sinks. It runs under `require-trusted-types-for 'script'`, and lint enforces this.
- No inline `<style>` (it uses constructable stylesheets), so it works under `style-src 'self'` without `'unsafe-inline'`.
- Zero runtime dependencies, and zero third-party requests unless the site owner configures their own TTS proxy or analytics endpoint.
- Saved settings are validated on every read. Tampered storage can't inject values.

A written threat model and a security audit report are not in this repository yet. Until they are, [what leaves the device](docs/features/architecture.md#what-leaves-the-device) and the [architecture decisions](docs/architecture/decisions.md) describe the main data flows and controls.
