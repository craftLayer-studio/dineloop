# Contribution and Documentation Governance

- Default branch is source of truth; protect it and use reviewed changes for shared work.
- Keep changes focused; avoid unrelated rewrites.
- Every behaviour/API/data/money change updates docs.
- Use clear commit messages and ADRs for material decisions.
- Never commit secrets, customer data, production exports or bank details.

## PR checklist
[ ] Problem/actor; [ ] acceptance criteria; [ ] tests/checks; [ ] tenant/role review; [ ] payment/ledger/refund review; [ ] privacy/security; [ ] error/offline states; [ ] analytics; [ ] docs/ADR; [ ] migration/rollback.

Review market/pricing docs quarterly and payment/security/regulatory docs before major releases or legal changes.
