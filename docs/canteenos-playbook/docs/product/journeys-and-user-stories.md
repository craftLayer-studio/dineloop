# Journeys and User Stories

## Diner: first order
Scan QR → confirm site/outlet → browse stock → add item/modifiers → review exact total → pay or pay-at-counter → receive status/token → collect → optional feedback/support. Acceptance: context cannot silently change; feedback never blocks; server is source of truth.

## Vendor: lunch rush
See new order once → accept/reject with reason → kitchen ticket → preparing → ready notification → verify token → collected → daily statement. Acceptance: duplicate webhook/refresh cannot duplicate ticket; stock update atomic; offline state visible.

## Payment pending
Initiate payment → provider delay → show “confirming” not paid/failed → verify signed webhook/provider status → confirm or safe failure → avoid duplicate charge → create support reference if unknown beyond threshold.

## Vendor settlement review
Select period → see opening balance, eligible gross, sponsor discount, refunds, platform/provider fees, tax on service fees, adjustments, settlement ID and closing payable → drill to source events → download statement → raise dispute.

## Institution review
Select site/period → view outlet activity, orders, service issues and complaints → filter → review document expiry/corrective actions → export with audit.

Each story must define role, preconditions, acceptance criteria, analytics, permissions and error states.
