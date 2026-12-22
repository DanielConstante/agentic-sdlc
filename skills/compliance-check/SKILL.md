---
name: compliance-check
description: Read-only audit of how the project handles personal data - inventory, encryption, access, vendors, consent, retention, deletion and audit trail. Use before shipping something that stores, exports, emails or deletes personal data, or to prepare for a security questionnaire.
---

# Compliance check

Read-only: read code, schema and config, and never write to a database. This finds engineering gaps. It is not legal advice, and which laws apply is a question for the user's counsel.

First establish what the product does, whose data it holds and where those people are. Look up the current official text for any framework you cite, and link it. Usual starting points: GDPR Articles 5 and 32, CCPA/CPRA, CAN-SPAM, CASL, HIPAA (only if the organisation is covered), SOC 2 criteria, NIST SP 800-171, WCAG 2.2.

1. **Inventory.** Each personal field: where it is stored, why, and whether it is needed. Include uploads, denormalised copies, and people without accounts.
2. **Exposure.** Page payloads, exports, logs, analytics and error tracking.
3. **Encryption.** In transit, at rest, and at field level for regulated identifiers.
4. **Access.** Admin roles, tenant isolation, departed staff, shared accounts.
5. **Vendors.** What is sent to each, including AI providers: account tier, training use, retention, region and contract.
6. **Consent.** Marketing separate from service mail, a working unsubscribe, a postal address where required, proof of consent.
7. **Retention.** What expires, and what is kept forever.
8. **Deletion and access requests.** Is there a real way to do it, covering files, backups and vendors?
9. **Audit trail.** Who changed access or personal data, and when.
10. **Credentials.** Owner, rotation and storage of each key, without printing any.

**Report:** ranked findings with `file:line`, whose data reaches whom, the source, and a root-cause fix. List CLEAN sections with evidence. List UNVERIFIED items with who can settle them and how. Treat the report as confidential: do not publish it or put it in a public repository.
