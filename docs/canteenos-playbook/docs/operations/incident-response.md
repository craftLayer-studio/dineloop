# Incident Response Playbook

## Roles
Incident commander; engineering lead; operations lead; support lead; security/privacy lead. One person may hold multiple roles in a small team, but assign them explicitly.

## Severity
SEV-0: food safety, suspected breach or systemic financial integrity issue. SEV-1: broad order/payment outage. SEV-2: one site/outlet degraded. SEV-3: minor issue with workaround.

## First 15 minutes
Declare severity; assign commander/technical owner; identify affected sites/time window; preserve logs/events; pause unsafe feature/transactions if needed; publish factual status/workaround; start timeline.

## Payment incident
Do not blindly retry charges or bulk refund. Disable affected method if needed; verify provider status and webhook backlog; reconcile before marking paid/failed; use least privilege for affected-user list.

## Data/security incident
Contain access, preserve evidence, rotate credentials, engage security/privacy/legal owner, follow current notification duties. Do not speculate publicly or delete evidence.

## Recovery
Confirm service and queue recovery; reconcile affected orders/payments/refunds; notify impacted stakeholders; complete blameless postmortem within five business days; assign corrective action owners/dates.
