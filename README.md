<div align="right">

**English** · [Bahasa Indonesia](README.id.md)

</div>

# Arsipin: correspondence, dispositions and archiving with electronic signatures

[![Vue.js](https://img.shields.io/badge/Vue.js-4FC08D?style=flat-square&logo=vuedotjs&logoColor=white)](#tech-stack)
[![Spring Boot](https://img.shields.io/badge/Spring_Boot-6DB33F?style=flat-square&logo=springboot&logoColor=white)](#tech-stack)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)](#tech-stack)
[![MinIO](https://img.shields.io/badge/MinIO-C72E49?style=flat-square&logo=minio&logoColor=white)](#tech-stack)

Arsipin is a correspondence and records system for one agency: incoming and outgoing letters, tiered dispositions, electronic signatures, and archives with retention periods. Letters are recorded and scanned, numbers are generated automatically, dispositions flow through a routed workflow with deadlines, outgoing documents are signed electronically with a verification QR, and archives are managed by classification and retention.

**Product form:** a Java-based office web application used on laptops inside one agency, with a full thesis documentation pack. It is built for one agency or one thesis defence, not as a shared service for many agencies.

## Table of contents

- [Background](#background)
- [Roles and permissions](#roles-and-permissions)
- [Features](#features)
- [Benefits](#benefits)
- [Design reference](#design-reference)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Data model](#data-model)
- [Key flows](#key-flows)
- [Security and reliability](#security-and-reliability)
- [Testing](#testing)
- [Development phases](#development-phases)
- [Customization](#customization)
- [Status](#status)
- [Getting started](#getting-started)
- [Author](#author)

## Background

Students need an application rich enough to design, build and test. Small agencies record letters by hand: letter numbers can duplicate, dispositions are untraceable, and archives are hard to search or nobody knows when they may be destroyed.

Correspondence has tiered workflows, numbering rules, document authenticity needs and retention rules, which is rich material for the design, implementation and testing chapters. The hard parts are not the forms but the rules around them: a number must never be issued twice, a signed document must never change silently, a confidential letter must stay invisible to people without a need to know, and an archive must not be destroyed before its retention ends.

## Roles and permissions

One agency per installation, not multi-tenant. Roles are access control inside one agency, enforced on the server. Hiding a menu in the app is never the control. A letter's confidentiality level and its work unit narrow what a role can see further.

| Role | Who | Can | Cannot |
| --- | --- | --- | --- |
| **Admin** | The system administrator of the agency | Manage users, roles, work units, classifications, letter types, number formats, templates, retention schedule and settings; unlock a user; run and restore backups; read the audit log | Read confidential letters unless also given a recipient role on that letter; sign a letter; edit or delete the audit log |
| **Leadership** | Head of the agency and heads of work units | Read letters addressed to their unit, give dispositions, approve and sign outgoing letters in their authority, see dashboards for their unit | Edit master data, change numbering, edit a signed letter, destroy archives |
| **Secretary** | Registry and archive officer | Register incoming letters, scan and attach files, draft and number outgoing letters, route dispositions, send letters, manage archives, loans and destruction records | Sign a letter, approve a destruction proposal, change the retention schedule, read confidential letters not addressed to them |
| **Staff** | Employees receiving dispositions | Read letters in dispositions sent to them, follow up, forward within their authority, draft outgoing letters for their unit, search the archive within what they may see | Number letters, sign, see letters outside their dispositions and unit, see the audit log |
| **Public verifier** (no login) | Anyone holding a signed document | Open the verification page behind the QR code and see whether the document is authentic | See the letter content, attachments or any internal data; the page shows only number, date, signer name and title, and a valid or invalid result |

Sensitive actions (signing, revising a signed letter, changing a letter's confidentiality, unlocking a user, approving destruction, changing the retention schedule) are always written to the audit log with who, what, why and when.

## Features

**Incoming letters**
- Registration with sender, letter number and date as written by the sender, subject, received date, a letter type, a classification code, the delivery channel (post, courier, hand, email) and the number of attached pages.
- Each incoming letter gets an agenda number per year, assigned atomically; the sender's own number is kept as a separate field, and a possible duplicate (same sender, same number, same date) is flagged before saving.
- Sensitivity: normal, important or confidential, plus an urgency flag (normal, urgent, immediate). Confidential letters are hidden from the list for anyone who is not a recipient.
- Scanning and attachments (PDF and common images). Every file is checked for size, type and viruses before it is stored; a rejected file never reaches storage and the reason is shown to the user.
- A letter can be a reply to, or a follow-up of, another letter; the thread is shown together.

**Outgoing letters**
- Drafting from a template for each letter type: official letter, internal memo, circular, assignment letter, invitation. Fields such as the number, date, recipient, copies and signer fill automatically.
- Drafts can have several editors; a review step by the head of the unit, then approval, then signing. A reviewer who rejects a draft must give a reason and the draft returns to the author.
- Output is a PDF made from the Word template, so staff can edit templates without a developer. The PDF layout is checked against the template before release; a failed conversion keeps the draft intact and reports the error.
- Copies (*tembusan*) and attachments are listed on the letter and the PDF.
- A number is reserved only when the letter is approved, never at draft time, so abandoned drafts do not burn numbers.

**Numbering**
- A configurable format, for example `{type}/{sequence}/{unit}/{month in roman}/{year}`, with a separate sequence per letter type, work unit and year.
- Atomic assignment in the database: two secretaries numbering at the same moment never receive the same number, and a rolled-back transaction does not leave a gap. A number that has been issued and then withdrawn is kept as *cancelled* with a reason, so a gap is always explainable.
- A new year starts a new sequence at one; a back-dated letter takes the next number with a note, never an already issued one.

**Electronic signature**
- A signer's signature image, the signing time and a SHA-256 hash of the final PDF are stamped on the document, with a QR code that opens the public verification page.
- This is an internal, non-certified signature: it proves integrity and origin inside the agency, not a certified signature from a trust provider. Whether the agency needs certified signatures is an open question for the owner.
- A signed document is locked. A correction is a numbered revision that references the original; the original stays and is marked *superseded*, and its QR then shows "replaced by revision".
- Signing needs the signer's password again; five wrong attempts lock the signing function for that user for a while and alert the admin.
- The verification page re-computes the hash from storage, so a tampered file in storage is reported as invalid.

**Dispositions**
- A disposition is an instruction attached to a letter, sent to one or more recipients with an instruction text, a priority and a deadline. Flows can be serial (one after another) or parallel (all at once).
- Recipients mark a disposition as read, in progress or done, with a note; the sender sees progress per recipient.
- Delegation and forwarding to a subordinate, within the recipient's authority only. The chain of who forwarded to whom is preserved.
- Automatic escalation: a reminder before the deadline, and after it passes, an escalation notice to the sender and the recipient's superior. Escalation never changes the recipient on its own.
- Rerouting when a recipient is inactive or on leave: the system proposes the delegate set on the profile, and if there is none, returns the disposition to the secretary.
- A disposition cannot be closed while a parallel branch is still open; closing it needs every recipient done or an explicit cancel with a reason.

**Archiving**
- A classification scheme (code, name, parent) and a retention schedule: active and inactive retention periods and the final fate (destroy or keep permanently) for each classification.
- When a letter is completed it moves to the active archive; when its active period ends it becomes inactive; at the end of the inactive period it is flagged as due for review. Nothing is destroyed automatically.
- Destruction needs a proposal by the secretary, approval by leadership, and a destruction record listing every item; permanent archives cannot be proposed for destruction. A legal hold flag blocks destruction of an item.
- Physical archive loans: borrower, date, due date, status (borrowed, returned, overdue) and a reminder.
- Full-text search over subject, sender, number, notes and the extracted text of scanned attachments (OCR); results respect the user's visibility rules, so a confidential letter never appears in someone else's results.
- OCR runs in the background; a failed OCR does not block the letter, and the file can be retried.

**Administration and security**
- Users, roles, work units and delegate settings. A letter's confidentiality limits who can see it, checked on the server.
- A chained audit log: each entry stores the hash of the previous one, so removing or changing an entry breaks the chain and is detected by a verification job.
- Email and in-app notifications for new letters, dispositions, deadlines, escalations and loans; email can be switched off by configuration.
- Reports and export: incoming and outgoing registers by period (the agenda book), disposition completion and delays per unit, archives due for review, loans outstanding; CSV and PDF.
- Import of the existing letter register from CSV with preview, row validation and a failed-rows report; re-importing does not duplicate letters.

**Thesis documentation pack:** requirements specification, ERD, use cases, data-flow diagram, interface design and test cases.

## Benefits

**For the student (thesis author):** a substantial application with complete documentation ready to defend.

**For the agency:** letters are traceable, outgoing documents can be verified as authentic, dispositions do not get lost, and archives are managed by the rules.

**For end users:** staff see what is asked of them and by when; leadership see what is stuck.

## Design reference

A style reference, not a copy. Images are in `../../refrensi-design/`.

- `web/dashboard/dashboard-xorba-project-management.png`: a pill-shaped top navigation (Overview, Projects, Calendar), a collapsible workspace sidebar, view tabs (List, Board, Timeline, Calendar, Analytics), and task tables grouped with a status column with badges, assignees with avatars, due dates and sub-task counts. An indigo accent on a clean white base.
- Used here on the letters and dispositions lists: grouping by work unit, a status column (draft, in disposition, done) with badges, disposition recipients with avatars, deadlines, a main "Letter" button at the top right, and list, board and calendar view tabs.

## Architecture

```mermaid
flowchart LR
    A["Vue 3 + PrimeVue"] --> B["Spring Boot"]
    B --> C[("PostgreSQL<br/>numbers, letters, dispositions, chained audit")]
    B --> D["MinIO<br/>attachments, PDF"]
    B --> E["LibreOffice<br/>template to PDF"]
    B --> F["Tesseract, ClamAV<br/>attachments"]
    B --> G["Email adapter"]
    H["Public verification page<br/>from the QR code"] --> B
```

## Tech stack

The users are agency staff on laptops, and a student who must explain the architecture to examiners. Java gives a layered structure that is easy to explain and suits a strict document application.

| Layer | Technology | Why |
| --- | --- | --- |
| Users and devices | Staff and leadership: laptop | Administrative work happens on the desktop. |
| UI | Vue 3 with PrimeVue | A full set of table and form components for office applications. |
| Backend | Java 21 with Spring Boot 3 | A mature layered architecture, transactions and security. |
| Database | PostgreSQL, one database per order | Atomic number sequences and built-in full-text search. Not multi-tenant. |
| Schema migration | Flyway | Tracked, repeatable schema changes. |
| Documents | Word templates and headless LibreOffice | Staff can edit templates easily; PDF output. |
| OCR | Tesseract | Scanned attachments become searchable. |
| Virus scan | ClamAV | Attachments are checked before storing. |
| Files | MinIO (S3-compatible) | Storage for attachments and documents. |
| Integration | Email through an adapter | Can be switched off by configuration. |

Versions in the skeleton: Spring Boot 3.5.16 on a Java 21 target (the machine used for the skeleton runs JDK 26, compiled with `--release 21`), Maven 3.10 through the wrapper, Vue 3.5 with PrimeVue 4, Vite and Vitest. Spring Initializr no longer offers Spring Boot 3, so the project was generated and then pinned to the 3.5 line by hand.

## Data model

Letter, Attachment, Classification, LetterType, WorkUnit, Employee, Role, Template, SequenceNumber, Disposition, DispositionRecipient, Signature, Archive, Retention, Loan, DestructionRecord, AuditLog.

Only `AuditLog` exists in the schema so far (migration `V1__baseline.sql`); the rest is planned.

## Key flows

- **Outgoing letter:** `draft`, `in review`, `approved` (number issued), `signed` (locked), `sent`, `archived`. Branches: `rejected` returns to draft with a reason; a correction after signing creates a numbered `revision`.
- **Incoming letter:** `registered`, `in disposition`, `followed up`, `completed`, `archived`.
- **Disposition:** `new`, `read`, `in progress`, `done`, with `forwarded` and `escalated` branches, and `cancelled` with a reason.
- **Archive:** `active`, `inactive`, `due for review`, then `destroyed` (through a proposal, approval and record) or `permanent`; a legal hold blocks destruction.
- **Verification:** scan QR, the server recomputes the hash of the stored PDF, and answers valid, replaced by a revision, or invalid.
- **Attachment intake:** upload, size and type check, virus scan, store, queue OCR; a failure at any step stops the file and tells the user why.

## Security and reliability

- Letter confidentiality is limited per role and per unit; checked on the server, including search results and downloads.
- Document hashes and a chained audit prove there are no silent changes; a scheduled job verifies the chain.
- Attachments are virus-scanned; size and file-type limits apply; files are stored under generated keys, never under the uploaded name.
- Passwords are hashed; signing asks for the password again; repeated failures lock and alert.
- Third-party services (email, OCR, virus scan, document conversion) sit behind adapters and fail closed: if the virus scanner is down, uploads are refused rather than accepted unscanned.
- Encrypted daily backup of the database and the file store, and a restore test.
- Secrets live only in `.env` on the server; the repository has `.env.example` without values.

## Testing

Unit tests for numbering and retention; a concurrency test for letter numbers; disposition and escalation flows; QR verification including a tampered file; audit chain verification; cross-role access security including confidential letters in search; documented test cases for the defence.

What exists now: a backend test that loads the application on an in-memory database with the baseline migration, checks that the health endpoint is public and that everything else needs login; and one frontend component test. Nothing else is tested yet.

## Development phases

1. Incoming and outgoing letters with numbering.
2. Dispositions and notifications.
3. Electronic signature and QR verification.
4. Archiving, retention and OCR.

## Customization

Agency name, logo, colours, classifications and letter types, number format, letter templates and the work-unit structure, retention schedule, confidentiality levels and deadlines, through configuration.

## Status

The project skeleton is installed and builds: a Spring Boot API (`backend/`) and a Vue 3 + PrimeVue frontend (`frontend/`) with passing starter tests and CI. The only schema object is the audit-log table. Features are not implemented yet.

## Getting started

### Requirements

- JDK 21 or newer (the skeleton was tested on JDK 26 with a Java 21 target)
- Node.js 24+ and npm
- PostgreSQL 16+ for running the API (not needed for the tests, which use an in-memory database)

### 1. Backend (API)

```bash
cd backend
./mvnw test                # tested: 3 tests pass
```

To run it against PostgreSQL, create an empty database and set `DB_URL`, `DB_USERNAME` and `DB_PASSWORD` (see `.env.example`), then:

```bash
cd backend
./mvnw spring-boot:run     # not tested here: no PostgreSQL on the build machine; health check: /actuator/health
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev                # http://localhost:5173, /api is proxied to port 8080
```

Set `API_PROXY_TARGET` to point the dev proxy at another API address.

### Tests

```bash
cd backend && ./mvnw test
cd frontend && npm test && npm run build
```

### Deployment and supporting services

Not tested. MinIO, ClamAV, Tesseract and headless LibreOffice are installed by hand on the VPS, and the application is wired to them through the variables in `.env.example`. Serve `frontend/dist` as static files and run the API behind Nginx. Containerisation is done by hand on the VPS and is not part of this repository.

## Author

**Rizky Eka Haryadi**  
[GitHub](https://github.com/Rizky28eka) · [LinkedIn](https://www.linkedin.com/in/rizky28eka/) · [Portfolio](https://heyeka.io)
