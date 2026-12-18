---
date: 2026-11-17
type: plan
status: draft
---
> Update 2026-12-18: see [[BIR POS rules for Sarry]]. Software used only internally skips accreditation but may still need a Permit to Use, so ask the RDO.

# Sarry Going Public Plan (2026-11-17)

> **Planning note only. Not legal or tax advice.** I'm not a lawyer or a tax adviser. Most tax sources
> below are accounting-firm and law-firm summaries, not the BIR's own text. Anything marked
> **UNVERIFIED** I could not confirm from a source. Before launch, ask the store's BIR Revenue District
> Office (RDO) or a tax adviser the questions in the [[#Questions to ask an RDO or tax adviser]] list.
> Searched on 2026-11-17. Rules change: check the links again before launch.

Goal: Sarry goes from a family app to a free public app for sari-sari owners (Android first), without
breaking BIR or other Philippine rules. Stays free, offline-first, no account, no supplier tie-in.

**What I read:** `CLAUDE.md`, [[Roadmap]], the newest dev logs, feature notes, `app.json`, `eas.json`,
`android/app/src/main/AndroidManifest.xml`, `src/i18n/en.ts` (all user-facing words), the receipt /
share / backup code.
**Missing:** `vault/06 Reference/Sari-Sari Owner Research.md` does **not exist** (the
[[Sarry Audit 2026-11-02]] found the same). This plan uses only your summary of the My Tindahan PH
research. **BloodLink** isn't in the vault either, so its deadline is an open question.

---

## 0. What Sarry does today (from the code)

| Area | What the code does | Where |
|---|---|---|
| Sale "receipt" | After Done, a sheet titled **"Sold"** with lines, **TOTAL**, **Paid by**, cash/change, store QR. **Share** sends text: `Sarry · Receipt`, time, lines, `TOTAL`, `Paid by`, `Ref. R-…`, `Salamat po!` | `src/components/ReceiptModal.tsx:157-162` |
| Receipts list | More → **Receipts**, each one can be shared again (same text) or **Void**ed (with PIN) | `src/app/receipts.tsx:115-120`, `en.ts` `receipts.*` |
| Utang payment | **"Bayad received"** sheet; Share text `Hi {name}! Bayad received: ₱… (GCash)…` | `src/components/BayadReceipt.tsx`, `en.ts:509-521` |
| Customer statements | **"Share statement"**; reminders and statements open SMS to the customer's phone | `en.ts:1762-1766`, `src/app/customer/[id].tsx:463,664` |
| Monthly report | PDF, footer "Made with Sarry on {date}" | `src/monthlyPdf.ts`, `en.ts:627-631` |
| Store name | "Shown on Home, receipts and statements" | `en.ts:643` |
| Customer data | `customers`: name, note, phone, utang limit, promise date/note. **No photo column.** Utang entries + payments with method and reference no. | `src/db.ts:136-148, 285-378` |
| Brand names | Text only: GCash, Maya, GoTyme, ShopeePay, Coins.ph, GrabPay, Globe, Smart, DITO, "GCash / Maya QR". Own cartoon icons, **no company logos** ([[Wallet look - Sarry list rows and own icons, not company logos]]). MariBank: not in the code. | `en.ts:120, 277-352` |
| GCash helper | Reads GCash/Maya notifications to offer a one-tap record. **Switched off** (Play Protect blocked it, [[Play Protect blocks APK with notification listener]]); no listener service in the manifest now. | `src/walletWatch.ts`, `en.ts:910-931` |
| Backup | A file with the database + photos (incl. your GCash/Maya QR), **not encrypted**, user sends it to Drive/Messenger. Warning already shown: "This file has your customers' names and utang. Only send it to people you trust." Automatic backup exists. `allowBackup: false` (Android cloud backup off). | `src/backup.ts`, `en.ts:2093`, `app.json` |
| Utang widget | Home-screen widget "What customers owe, and **who owes the most**" | `app.json` widgets |
| Snap | Has an auto-sell mode ("Sell items Snap knows", sells without asking once trained) | `en.ts:1094, 1507` |
| Languages | `tl.ts` and `ceb.ts` are **empty** (fall back to English) | `src/i18n/` |

**Words I searched `en.ts` for and did NOT find:** "official", "invoice", "BIR", "VAT", "tax".
That's good. The risk words are "Receipt", "Ref.", "Statement", "Bayad received".

---

## 1. BIR-safe positioning

### 1.1 Where the line seems to be

**Facts from sources:**
1. **Every business must register with the BIR, even a small sari-sari store.** There's no
   small-size exemption from registering. Store owners show their Certificate of Registration (Form 2303).
   Source (law commentary, secondary): [Respicio: BIR registration for sari-sari stores](https://www.respicio.ph/commentaries/bir-registration-requirements-for-sari-sari-stores-and-small-businesses-1).
   Most stores are "micro" taxpayers (gross sales under ₱3M) under EOPT:
   [PwC: taxpayer classifications under EOPT](https://www.pwc.com/ph/en/tax/tax-publications/taxwise-or-otherwise/2024/new-taxpayer-classifications-under-the-eopt-law.html).
2. **Since RR 7-2024 (effective 27 Apr 2024) the *invoice* is the main proof of sale.** Official
   receipts, order slips and similar papers are now only "supplementary documents" and can't be used
   to claim input VAT.
   Sources: [KPMG](https://kpmg.com/us/en/taxnewsflash/news/2024/07/tnf-philippines-updated-invoicing-requirements.html),
   [Grant Thornton on RR 7-2024 / 11-2024](https://www.grantthornton.com.ph/insights/articles-and-updates1/tax-notes/clarification-on-the-invoicing-requirements-per-rr-no-7-2024-as-amended-by-rr-no-11-2024/),
   [Forvis Mazars](https://www.forvismazars.com/ph/en/insights/tax-alerts/ease-of-paying-taxes-act/vat-invoicing-requirements-eopt-act),
   BIR text: [RR 11-2024 (PDF)](https://bir-cdn.bir.gov.ph/BIR/pdf/RR%2011-2024.pdf).
   Supplementary documents are reported to need a printed or stamped line like "This document is not valid for
   claim of input tax" ([Forvis Mazars](https://www.forvismazars.com/ph/en/insights/tax-alerts/ease-of-paying-taxes-act/vat-invoicing-requirements-eopt-act)).
   The exact wording and whether it applies to a non-BIR app's text message: **UNVERIFIED**.
3. **Machines and software that *issue invoices or receipts* need BIR accreditation**: cash register
   machines, POS (with or without hardware), e-receipting and e-invoicing software. The software maker
   gets accredited, and **each store registers each machine it uses**. Some machines used only for
   internal purposes are reported to be outside the rule. Source:
   [RMO 24-2023 digest (BIR)](https://bir-cdn.bir.gov.ph/local/pdf/RMO%20No.%2024-2023%20Digest%20FINAL.pdf),
   [Makati Law Firm summary](https://www.makatilawfirm.com/2023/06/26/rmo-no-24-2023-revised-bir-accreditation-rules-for-pos-crm-e-invoicing-and-sales-receipt-systems/),
   [Context.ph](https://context.ph/2023/07/22/bir-modifies-rules-process-in-accreditation-of-sales-machines/).
4. **Software used as the store's *books of accounts* is a "Computerized Accounting System" (CAS)** and needs
   its own BIR registration (an Acknowledgement Certificate).
   Sources: [Grant Thornton on CAS under EOPT](https://www.grantthornton.com.ph/insights/articles-and-updates1/lets-talk-tax/eopt-on-computerized-accounting-system-cas-to-secure-or-not-to-secure-new-acknowledgment-certificate/),
   [BusinessWorld](https://www.bworldonline.com/economy/2024/07/08/606841/the-eopt-law-on-computerized-accounting-systems-cas).

**My reading (UNVERIFIED, not a BIR ruling):** I found no BIR text that says "an inventory or utang
app is exempt". The safe line is that Sarry should never do any of these 3 things:
- **(a) Make something the customer gets as proof of the sale** that looks like an invoice or official
  receipt: a serial number, "Receipt", TOTAL/VAT lines, store TIN.
- **(b) Present itself as the store's books of accounts**, or as tax-ready records (that's CAS).
- **(c) Compute or show VAT, percentage tax, the 8% option**, or any tax figure.

What stays fine: stock counts, an owner's own sales log, utang list, reminders, the owner's private
monthly summary. **Ask an RDO to confirm this** (see the questions at the end).

**The store owner's own duty never moves to Sarry:** a BIR-registered store still issues its own
BIR-registered invoices and keeps its own books. Sarry can't replace either. My Tindahan PH says the
same (from your research; I didn't open their page).

### 1.2 Every place in Sarry that could look official

| # | Where | Today | Risk | Safer wording |
|---|---|---|---|---|
| 1 | Shared sale text, `ReceiptModal.tsx:157-162` | `Sarry · Receipt` … `TOTAL` … `Ref. R-12` … `Salamat po!` | **High.** It goes to the customer, has a serial-like "Ref." and looks like a receipt. | Header `Sarry · Sales record`; `Ref.` → `Record no.`; add last line **"Sales record only, not an official receipt or invoice."** |
| 2 | Re-shared receipt, `receipts.tsx:115-120` | Same text | High | Same fix (share one helper so both match) |
| 3 | More → **Receipts** (`en.ts:132`, `receipts.*`, `receipt.savedWhere`) | "Receipts", "No receipts yet", "Void this receipt?" | Medium (only the owner sees it) | "Sales records" / "Mga benta"; "Void this sale?" |
| 4 | Sale sheet title `receipt.sold` "Sold" | OK | Low | Keep. Add the small footer line on the sheet too. |
| 5 | Tour texts `en.ts:679, 817`: "Done gives the receipt and the sukli" | "receipt" | Low | "Done shows the total and the sukli" |
| 6 | **Bayad received** sheet + share text (`en.ts:509-521`) | "Bayad received: ₱… (GCash)" | Medium: it acts like an acknowledgement receipt | "Bayad noted" / "Naitala ang bayad"; add "Utang record only, not an official receipt." |
| 7 | **Share statement** (`en.ts:1762`) | "statement" | Medium: "Statement of Account" is one of the BIR document names in RR 11-2024 | "Utang summary" / "Listahan ng utang" |
| 8 | Store name hint (`en.ts:643`) | "Shown on Home, receipts and statements" | Low | "Shown on Home and shared records" |
| 9 | Monthly report PDF footer (`en.ts:631`) | "Made with Sarry on {date}" | Low | Add "For the owner's own use. Not books of accounts or a tax record." |
| 10 | GCash helper `markedSale` (`en.ts:927`) | "{receipt} is now paid by {wallet}" | Low | "{sale} is marked as paid by {wallet}" (marked by you, not confirmed by GCash) |
| 11 | "Paid by" on every record | "Paid by GCash" | Low | Keep, but the [[#4. Product plan for going public|confirm step]] should save "you checked: yes/no". |
| 12 | Never add later | "Official receipt", "OR", "invoice", "VAT", "TIN on receipt", "BIR-ready", "Z-reading" | High | Don't add any of these unless Sarry takes Path B |

**2026-11-17: rows 1-10 built** (English only, NOT tested on the phone): [[Wording pass - not an official receipt]].
Row 11 (the "you checked: yes/no" step) is still a later feature (section 4, step 6).

### 1.3 Two paths

**(A) Stay a record-keeping tool with clear disclaimers (recommended default)**
- Work: the wording pass above (about 1 session), disclaimer on About / first run / store listing, a
  privacy policy page. Maybe 2-4 sessions in all.
- Cost: ₱0 from the BIR side. Play account US$25 (see section 3).
- Keeps offline, no account, no server.
- Limit: Sarry can never be the store's BIR receipt machine or its books of accounts. Say so plainly.

**(B) A future BIR-accredited path (explain only, don't build)**
- **Who:** you, as the software developer/supplier, apply through the BIR's **eAccReg** system, then
  hand in documents at the RDO where your business is registered. After that, **every store using it**
  must register its own device(s) with its RDO before use.
  ([RMO 24-2023 digest](https://bir-cdn.bir.gov.ph/local/pdf/RMO%20No.%2024-2023%20Digest%20FINAL.pdf), [Makati Law Firm](https://www.makatilawfirm.com/2023/06/26/rmo-no-24-2023-revised-bir-accreditation-rules-for-pos-crm-e-invoicing-and-sales-receipt-systems/))
- **What the software must do** (secondary sources; the exact list is Section IV(5) of RMO 24-2023,
  which I didn't read, so **UNVERIFIED**): BIR-format invoices (VATable / VAT / exempt / zero-rated
  split), an electronic sales journal, X and Z readings, a grand total that can't be reset, an audit
  trail, and a system demo to the BIR.
  ([Respicio: POS registration](https://www.respicio.ph/commentaries/bir-registration-requirements-for-pos-systems-and-web-based-sales-platforms),
  [Respicio: audit trail](https://www.respicio.ph/commentaries/audit-trail-requirements-for-pos-accreditation-in-the-philippines))
- **Fee:** reported as **free** at the BIR ([KwikPOS](https://www.kwikpos.ph/blogs/point-of-sale/bir-pos-accreditation-process), [Makati Law Firm](https://www.makatilawfirm.com/2023/06/26/rmo-no-24-2023-revised-bir-accreditation-rules-for-pos-crm-e-invoicing-and-sales-receipt-systems/)).
- **Time:** reported certificate within ~20 working days *after* complete documents and a demo
  ([8box](https://8box.solutions/rmo-no-24-2023/), secondary). Building the features first would take
  months for one developer (**my estimate**).
- **Hidden costs (my estimates, UNVERIFIED):** registering yourself as a business (DTI name + BIR +
  mayor's permit), likely a tax adviser to prepare the application, a thermal printer for real
  invoices, and possibly a **server** if the e-invoicing / sales-data sending rules (RR 11-2025 / EIS)
  reach POS users later ([Respicio](https://www.respicio.ph/commentaries/bir-registration-requirements-for-pos-systems-and-web-based-sales-platforms) says most POS users aren't covered *yet*). A server breaks "offline, no account".
  Re-accreditation is also needed when certificates expire ([PwC on RMC 72-2025](https://www.pwc.com/ph/en/tax/tax-publications/tax-alerts/2025/tax-alert-22.html)).
- **Verdict:** not realistic for a solo student now. Look again only if many owners say they need it
  and someone can fund a tax adviser.

### 1.4 Disclaimer drafts
Tagalog and Bisaya need a native speaker to check them (same rule as `src/i18n/tl.ts`).

**About screen (long)**
- **EN:** Sarry is a list and stock tool for your store. It is not a BIR-registered POS and it does
  not issue official receipts or invoices. If your store is registered with the BIR, you still issue
  your own BIR invoices and keep your own books of accounts. Sarry does not give tax advice. All your
  data stays on this phone: back it up often. Sarry is not connected to GCash, Maya or any bank or
  telco; it only records what you type.
- **TL:** Ang Sarry ay listahan at gamit sa imbentaryo ng tindahan mo. Hindi ito BIR-registered na POS
  at hindi ito naglalabas ng opisyal na resibo o invoice. Kung rehistrado sa BIR ang tindahan mo, ikaw
  pa rin ang magbibigay ng BIR invoice at mag-iingat ng sarili mong libro (books of accounts). Hindi
  nagbibigay ng payo sa buwis ang Sarry. Nasa phone na ito lang ang lahat ng data mo, kaya mag-backup
  palagi. Hindi konektado ang Sarry sa GCash, Maya o anumang bangko o telco; itinatala lang nito ang
  tina-type mo.
- **CEB:** Ang Sarry usa ka listahan ug gamit sa imbentaryo sa imong tindahan. Dili kini BIR-registered
  nga POS ug dili kini mohatag og opisyal nga resibo o invoice. Kung rehistrado sa BIR ang imong
  tindahan, ikaw gihapon ang mohatag og BIR invoice ug magtipig sa imong kaugalingong libro (books of
  accounts). Dili mohatag og tambag bahin sa buhis ang Sarry. Anaa ra sa kini nga phone ang tanan nimong
  data, busa pag-backup kanunay. Dili konektado ang Sarry sa GCash, Maya o bisan unsang bangko o telco;
  gitala lang niini ang imong gi-type.

**Onboarding (one line, first run)**
- **EN:** Sarry keeps your store's list: stock, sales and utang. It's not a BIR receipt machine.
- **TL:** Listahan ng tindahan mo ang Sarry: paninda, benta at utang. Hindi ito makina ng resibo para sa BIR.
- **CEB:** Ang Sarry mao ang listahan sa imong tindahan: baligya, halin ug utang. Dili kini makina sa resibo para sa BIR.

**Footer on shared records**
- **EN:** Sales record only, not an official receipt or invoice.
- **TL:** Talaan lang ng benta, hindi opisyal na resibo o invoice.
- **CEB:** Rekord lang sa halin, dili opisyal nga resibo o invoice.

**Store listing** (short description, max 80 characters, plus a paragraph at the end of the long description)
- Short (EN): `Stock, sales and utang list for sari-sari stores. Offline. Not a BIR POS.`
- **EN:** Sarry is a record-keeping app, not a BIR-accredited POS, and it does not issue official
  receipts or invoices. Store owners remain responsible for their own BIR registration, invoices and
  books. Not affiliated with GCash, Maya or any bank, e-wallet or telco.
- **TL:** Ang Sarry ay app na panlista, hindi BIR-accredited na POS, at hindi ito naglalabas ng
  opisyal na resibo o invoice. Ang may-ari pa rin ng tindahan ang responsable sa sariling BIR
  registration, invoice at libro. Walang kaugnayan sa GCash, Maya o anumang bangko, e-wallet o telco.
- **CEB:** Ang Sarry usa ka app nga panglista, dili BIR-accredited nga POS, ug dili kini mohatag og
  opisyal nga resibo o invoice. Ang tag-iya sa tindahan gihapon ang responsable sa kaugalingong BIR
  registration, invoice ug libro. Walay kalabutan sa GCash, Maya o bisan unsang bangko, e-wallet o telco.

See also [[Store listing in English Tagalog Bisaya]].

---

## 2. Other legal and policy checks

### 2.1 Data Privacy Act (RA 10173)
**Facts from sources**
- Someone who handles personal data only for **personal, family or household affairs** isn't treated
  as a data controller ([IRR, NPC copy](https://privacy.gov.ph/wp-content/uploads/2023/06/IRR_RA-10173-as-amended.pdf); [IRR, Senate copy](https://ldr.senate.gov.ph/sites/default/files/2022-03/IRR-of-the-DPA.pdf)). A store is a business, so **my reading** is that this exemption likely does **not** cover a store's utang list (**UNVERIFIED**).
- Registering with the NPC is only required for 250+ employees, sensitive data of 1,000+ people, risky
  processing, or automated decision-making/profiling
  ([NPC Circular 2022-04](https://privacy.gov.ph/wp-content/uploads/2023/05/Circular-2022-04.pdf)). A
  single sari-sari store is far below this. Snap is product recognition, not profiling people (my reading).
- The NPC has acted hard against **debt shaming** by lending apps: contacting a borrower's contacts and
  showing debts publicly
  ([Inquirer](https://newsinfo.inquirer.net/1164837/online-lendings-ugly-side-debt-shaming), [NPC Circular 20-01](https://privacy.gov.ph/wp-content/uploads/2022/02/NPC-Circular-No.-20-01.pdf)). Sarry is not a lender, but utang features should stay **between the owner and that one customer**.

**Who is who (my reading, UNVERIFIED):**
- The **store owner** decides what to record, so they are the **personal information controller** for
  their customers' data.
- **You (the developer)** receive none of that data (no server, no analytics), so for that data you
  are likely neither controller nor processor. Keep it that way: no crash upload, no analytics,
  no cloud, without a new privacy review.
- You're still responsible for an honest **app privacy policy** (Play requires it, section 3).

**What Sarry needs** (none of this is built):
1. **Privacy policy** (app-level, on the website + a link in the app). Outline below.
2. **A short notice the owner can use with customers**, shown once when adding the first utang customer. Example: "Isinusulat ko sa app ang pangalan, numero at utang mo para sa listahan ng utang. Dito lang ito sa phone ko." The owner tells the customer; Sarry doesn't ask the customer.
3. **Collect less:** customer name + optional phone is enough. Don't add customer photos, IDs or addresses. Utang today has no photos; keep it that way, or make a photo optional with a warning.
4. **Retention:** an option to delete a customer and their history after they're fully paid (check if delete exists today), and a "paid off for 6+ months" cleanup hint.
5. **Utang widget:** "who owes the most" shows a customer name and amount on the phone's home screen, where anyone at the counter can see it. Make the name off by default in a public build (show only the total), or hide it when the app lock is on.
6. **Backup safety:** the backup file holds every customer's name, phone and utang plus your GCash/Maya QR, **unencrypted**. Already warned on screen. Later: an optional backup password; never auto-send to a group chat.
7. **Sharing:** statements and reminders only go to that customer's own number (they do today). No "post the list" or group-share of debtors, ever.
8. App lock and the recents cover already exist; mention them in the privacy policy.

**Privacy policy outline (adapt):**
1. Who we are (developer name, contact email/Facebook page).
2. The short version: Sarry has no account and no server. **Everything you type stays on your phone.** We (the developer) can't see it.
3. What the app stores on your phone: products, stock, prices, sales, expenses, customers (name, phone, utang, promises, notes), payment records you type, photos you take, your QR images, settings.
4. Permissions and why: camera (barcodes, product photos, Snap); notifications (reminders); biometrics (app lock). Internet: say what it's used for, or remove it (check, section 3).
5. Sharing: only when *you* tap Share/SMS/backup, to the app you pick. We don't sell or receive data.
6. Backups: the file has customer data; you choose where it goes; keep it private.
7. Your customers' data: you are responsible for it as the store owner; tell customers you record their utang; delete it when no longer needed.
8. Children: not made for children.
9. Deleting data: uninstalling deletes everything (Android cloud backup is off), so back up first.
10. Changes to this policy + date.
11. Contact for privacy questions.
Existing draft: the website worktree has [[Privacy policy and Data safety]] (status todo) and a privacy page update (not pushed, see [[2026-11-14]]).

### 2.2 GCash, Maya, MariBank and other brands
- Google Play: don't use another party's **logos or brand names without permission or in a way that
  could confuse users**, and don't mislead users about a connection to another company
  ([Play IP policy](https://support.google.com/googleplay/android-developer/answer/9888072?hl=en),
  [Impersonation](https://support.google.com/googleplay/android-developer/answer/9888374)).
- **Safe (my reading, UNVERIFIED for PH trademark law):** plain-text names that describe what the user
  records ("GCash cash-in", "Maya QR you saved"), with "Not affiliated with…" on the listing.
- **Needs written permission:** any logo, brand colors used as an icon, a brand name in the app
  title/icon/screenshots, "official partner", "works with GCash".
- **Wording rule:** Sarry **records** payments the owner types. Never "receives", "verifies",
  "confirms" or "syncs with" GCash/Maya. Use "Marked as GCash" and "You checked your GCash app".
- Keep the **GCash helper off** in public builds (notification access is a Play review risk, and it
  reads GCash's own notifications; the Play rules for this were **UNVERIFIED**:
  [Play Protect dev guidance](https://developers.google.cn/android/play-protect/warning-dev-guidance?hl=en)
  says reading notification content without explicit consent isn't allowed).
- Keep the git-ignored real-logo product art out of the app, website and listing (already a rule in [[Roadmap]]).
- MariBank isn't in the code. If added, plain text only, same rules.

### 2.3 The name "Sarry"
- Web search for an app named exactly "Sarry" found none. Close names: **Sharry** (an office-building app
  and a ride-sharing platform), [Sharry Skyline](https://apps.apple.com/app/id1631526739).
  Different field, but similar sound. **Play Store search and IPOPHL search: not done (UNVERIFIED).**
- How to check (by hand, ~30 min):
  1. IPOPHL: [Trademark FAQs](https://www.ipophil.gov.ph/help-and-support/trademark/) → Trademark
     Search (WIPO Publish) and the WIPO Global Brand Database. Search "SARRY", "SARI", "SHARRY" in
     **class 9** (software) and **class 42** (software services), plus class 35.
  2. Play Store: search "Sarry", "Sarry sari-sari", look at app names and developer names.
  3. Facebook page name and the website domain are already in use by you (see [[Website]]).
- Filing your own mark is optional: IPOPHL lists **₱1,200 per class for small entities**
  ([IPOPHL filing](https://www.ipophil.gov.ph/trademark/filing/); the FAQ shows ₱1,212, so check the
  [fee schedule](https://www.ipophil.gov.ph/services/schedule-of-fees/trademark-related-fees/)).

### 2.4 Marketing claims to avoid
The Consumer Act bans selling through false claims or by hiding facts
([DTI FTEB](https://cda.gov.ph/wp-content/uploads/2021/01/DTI-FTEB-presentation.pdf), [RA 7394](https://chanrobles.com/republicactno7394.htm)).
Never say: **"BIR-compliant", "BIR-ready", "tax-ready", "official receipt", "e-invoice", "POS"
(alone), "accredited", "guaranteed profit / kikita ka", "never lose data", "100% accurate stock",
"connected to GCash/Maya", "secure bank-level"**.
OK to say: "free", "works offline", "no account", "your data stays on your phone", "helps you see
what's running out", "keeps your utang list".

### 2.5 Terms of use outline
1. What Sarry is: a free record-keeping tool, provided "as is", no warranty.
2. Not tax, legal or accounting advice; not a BIR POS, receipt, invoice or books of accounts.
3. **Your data is your responsibility:** it lives only on your phone; uninstalling, a lost or broken
   phone, or clearing app data deletes it; back up regularly. We can't recover it.
4. Check the numbers: stock, totals, Snap suggestions and utang can be wrong; you confirm every sale.
5. Customer data: you're the one collecting it; follow the Data Privacy Act; don't shame or post debts.
6. Payments: Sarry only records what you type; it doesn't move, receive or confirm money.
7. Third-party names belong to their owners; no affiliation.
8. Limitation of liability (as far as the law allows): a lawyer should write this part (**UNVERIFIED** how far a PH disclaimer can go).
9. Changes, contact, governing law (Philippines).

---

## 3. Play Store readiness

### 3.1 Requirements (as of 2026-11-17)
| Requirement | What it says | Source |
|---|---|---|
| Developer account | Personal or organization; one-time **US$25**; government ID check. Organization needs a **D-U-N-S** number (needs a registered business). Reportedly can't switch account type later. | [Play Console Help 9198012](https://support.google.com/googleplay/android-developer/answer/9198012?hl=en); fee/D-U-N-S/no-switch details from secondary guides ([example](https://afkarsoftware.com/en/blog-detail/google-play-personal-vs-organization-duns-2026/)) |
| Testing for new personal accounts | Accounts made after 13 Nov 2023: a **closed test with ≥12 testers opted in for 14 days in a row** before you can apply for production | [Play Console Help 14151465](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en) |
| Target API | New apps and updates must target **Android 16 (API 36)** since 31 Aug 2026 | [Play Console Help 11926878](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en-AU) |
| Format | AAB for new apps (**UNVERIFIED** today; it has been the rule since 2021 from memory) | – |
| Data safety form | Required **even if the app collects no data** | [Play Console Help 10787469](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en) |
| Privacy policy | A link in Play Console **and** inside the app; live public URL, not a PDF | same + [User Data policy 10144311](https://support.google.com/googleplay/android-developer/answer/10144311) |
| Financial features declaration | Every app must answer it; apps with financial features declare them | [Play Console Help 9876821](https://support.google.com/googleplay/android-developer/answer/9876821?hl=en). How Play treats an utang tracker: **UNVERIFIED** (answer honestly: no lending, no money movement) |
| Content rating | IARC questionnaire (**UNVERIFIED**, not searched) | – |
| Third-party brands | See 2.2 | [9888072](https://support.google.com/googleplay/android-developer/answer/9888072?hl=en) |
| Developer verification **outside** Play | Starts 30 Sep 2026 in Brazil, Indonesia, Singapore and Thailand; **global in 2027**. The website APK will need a verified developer + registered package name and key then. | [Android Developers Blog](https://android-developers.googleblog.com/2026/03/android-developer-verification-rolling-out-to-all-developers.html), [Help](https://support.google.com/android-developer-console/answer/16561738?hl=en) |
| App signing | Play App Signing: you can **upload your existing signing key** (PEPK tool) or let Google make one | [Play Console Help 9842756](https://support.google.com/googleplay/android-developer/answer/9842756?hl=en) |

### 3.2 Sarry's current config vs. those requirements
| Item | Now | Gap / to do |
|---|---|---|
| Package name | `com.mikkei.sarry` | **Keep it forever.** Changing it = a different app; users lose data. |
| Version | 1.8.0, versionCode 13 | Every upload needs a higher versionCode. |
| Signing | EAS manages the key ([[Local Android build]]) | **Most important:** in Play Console, choose **"use my existing key"** and upload the EAS key. If Google makes a new key, Play can't update over the website APK. People would have to uninstall, and with `allowBackup: false` **all their data is lost**. Check the SHA-256 fingerprints match before anyone switches. Download a copy of the key (`eas credentials`) and store it safely offline. |
| Target SDK | 36 (Expo SDK 57 default in `expo-modules-core`) | Meets API 36. Confirm in the built AAB. |
| minSdk | 26 | Fine. |
| Format | `production` profile = app-bundle ✓; all builds so far were `preview` APKs | First production AAB build not done yet. |
| Permissions (main manifest) | CAMERA, INTERNET, MODIFY_AUDIO_SETTINGS, READ/WRITE_EXTERNAL_STORAGE (≤ API 32), **SYSTEM_ALERT_WINDOW**, USE_BIOMETRIC, USE_FINGERPRINT, VIBRATE | **SYSTEM_ALERT_WINDOW** ("draw over other apps") has no user-facing use: find which library adds it and remove it from release. **INTERNET:** the Data safety answer has to explain it, so check if a release build needs it at all. Check the merged manifest for POST_NOTIFICATIONS (expo-notifications). |
| Notification listener | Not in the manifest (helper off) | Keep off for Play. |
| Camera texts | "scan barcodes" / "take product photos" | Fine. Add "Snap recognizes products". |
| Privacy policy URL | Draft on the unpushed `website` branch | Publish the page; add a link in Settings → About. |
| Data safety answers | Not done | Likely "no data collected or shared" (it never leaves the phone) — **but** confirm no library sends crash data/analytics. |
| Size | Not measured for an AAB | Check in Play Console after the first upload ([[Phase 6 - APK Size Trim]]). |
| Store listing | Feature note exists | [[Store listing in English Tagalog Bisaya]] + disclaimer above. |
| App access for reviewers | No account; PIN lock is optional | If lock is on by default anywhere, give reviewers instructions. |
| Testers | None set up | 12+ testers for 14 days (section 4.4). |
| Languages in app | `tl.ts`, `ceb.ts` empty | Needed before "local language by default". |

---

## 4. Product plan for going public

A lot of the list you gave already exists in code (marked ✓). Order, most important first:

| # | Step | Today | What's left | Size |
|---|---|---|---|---|
| 0 | **Wording pass + disclaimers** (section 1.2, 1.4) | – | All of it | 1-2 sessions |
| 1 | **Data safety** | ✓ Backup & restore, ✓ automatic backup, ✓ reminders, ✓ privacy warning | Test restore on a **second phone**; warn before uninstall / "changing phones?" guide; optional backup password; the signing-key step in 3.2; the Utang widget name off by default | 2-3 sessions |
| 2 | **Tingi / loose items** | ✓ [[Sell loose items by amount from Home]] (done), [[Tingi per-pack]] (doing) | Finish + phone test | 1-2 |
| 3 | **Kuha sa tindahan** (family takes items for own use) | Not in code. A `pull_outs` table exists for expired items | Reuse pull-outs with a reason "Kinuha (own use)", out of stock but not a sale, shown in the monthly report | 1-2 |
| 4 | **Utang reminders** | ✓ SMS reminder, ✓ promise to pay, ✓ utang limit, ✓ overdue bell. Feature note [[Utang reminders and credit limit]] still says todo | Update the note to match the code; phone test; maybe a weekly "who to remind" list | 1 |
| 5 | **GCash / e-load log** | ✓ [[GCash and load services]] (doing): cash-in/out, load, wallets per SIM | Finish its phone test | 1 |
| 6 | **"Confirm payment received" step** | "Paid by GCash" is a chip; utang payments save a reference no. | On a non-cash sale: "Did you see it in your GCash/Maya app?" Yes / Not yet. Save it. "Not yet" list on Home. Optional reference no. for sales. Never claims GCash confirmed it. | 2 |
| 7 | **Two-phone sharing, simple version** | [[Multiple phones syncing]] says it needs a server | v1 = **export / import a copy** (phone A sends a file, phone B opens it read-only or replaces its data). No merge, no server. | 2-3 |
| 8 | **Snap to Sell: top-3, never auto-sell** | Snap asks or auto-sells ("Sell items Snap knows") | Public build: always show the top 3 and the owner taps one. Hide or remove auto-sell (decision needed, see questions). | 1-2 |

### 4.1 Onboarding for a first-time owner (never used a POS)
Today: a 2-step Welcome with Simple mode + an optional tour ([[First run - do first, read less]]).
- **Language first:** Tagalog / Bisaya / English chooser, default from the phone language. Needs
  `tl.ts` + `ceb.ts` filled and checked by real speakers. Big job: ~1,800 lines in `en.ts`.
- **3 steps:** (1) store name, (2) add 3 products (barcode, Essentials or photo), (3) do one practice sale.
- **Sample data:** "Try with a sample store" fills ~10 common products and 1 sample utang customer,
  marked as sample, with one button to clear them all. Never mixed into real backups.
- The disclaimer onboarding line (1.4) on step 1, one sentence, no popup.

### 4.2 Feedback and support
- The **Facebook page** exists ([[Facebook page look - same as the website]]). Use it for support and
  updates. A **private Facebook group** for testers.
- In-app **"Suggest a feature"** + **"Report a problem"** in More: opens Messenger/email with the
  app version filled in. The error log can be attached **only if the user taps it** (it may hold
  product names; it's already scrubbed, see [[2026-11-09]]).
- Set one support time per week, so support doesn't eat build time.

### 4.3 Beta testers from nearby stores
- Play needs **12+ testers for 14 days in a row** (Google accounts). Aim for **15-20** so a dropout
  doesn't reset the clock.
- Mix: family's store, 3-5 nearby sari-sari owners, friends/classmates with Android phones to fill the count.
- First give it to 3-5 real stores as the website APK ([[APK download for limited testers]]), signed
  with the same EAS key, so they can later move to the Play version without losing data.
- Ask each store 3 questions after a week: what did you use, what confused you, what's missing.

---

## 5. Risks and open questions

### 5.1 Top 10 risks (most serious first)
1. **Data loss.** Everything is on one phone; Android cloud backup is off; a wrong signing key or a
   package change forces an uninstall. → Signing-key step, restore test on a 2nd phone, backup nudges.
2. **Tax confusion.** An owner shows a shared "Receipt" as proof of sale, or thinks Sarry handles BIR.
   → Wording pass + disclaimers before any public release.
3. **Wrong stock / totals.** Bugs, Snap picks the wrong item, and lots of features have never been
   tested on the phone (see [[Roadmap]] "NOT tested" lines). → Phone test passes, Snap never auto-sells.
4. **Privacy of utang customers.** The widget shows a name + debt; backups unencrypted; shared
   statements. → 2.1 items.
5. **Solo-developer time.** Many features are built but untested; public users add support load. →
   Freeze new features until the test pass and the wording pass are done.
6. **Support burden.** Owners new to apps message for help daily. → Tour, sample store, one support slot a week.
7. **Bad translations.** Tagalog / Bisaya written without a native-speaker check can confuse owners, or
   make a disclaimer say something else. → A real speaker checks every line before it ships.
8. **Play review / policy.** Notification access, SYSTEM_ALERT_WINDOW, brand names, Data safety
   answers not matching. → Remove, keep the helper off, answer carefully.
9. **Brand / name conflict.** GCash/Maya names; "Sarry" not checked at IPOPHL or on Play. → 2.2, 2.3.
10. **Developer verification for the website APK (2027).** Sideloaded installs may need a verified
    developer then. → Same account, same key, register the package name early.

### 5.2 Questions to ask an RDO or tax adviser
1. Does an offline app that keeps the owner's own sales list and shares a text "sales record" (with a
   "not an official receipt" line) need accreditation under RMO 24-2023?
2. Is the monthly summary PDF OK if it says "not books of accounts"?
3. Does a shared utang payment note ("Bayad noted") count as an acknowledgement receipt that needs the
   input-tax line?

---

## Open questions for Mikkei
1. **Your family store's BIR status:** registered (with Form 2303 and its own invoices), or not yet? It
   changes how strongly the app should talk about BIR.
2. **Charge later, or free forever?** (Paid plans mean a Play merchant account and tax on your own income.)
3. **Personal or organization Play account?** Organization needs a registered business + D-U-N-S, but
   skips the 12-tester rule.
4. **How many testers can you really get** for 14 days in a row (12 needed, 15-20 safer), and how many
   nearby stores?
5. **Weekly hours for Sarry**?
6. **Snap auto-sell:** remove it for everyone, hide it behind a setting, or keep it only in your build?
7. **Utang widget:** show the top debtor's name only when the app lock is off, never, or keep as is?
8. **Website APK vs Play first:** keep giving the APK to nearby stores before Play, or wait and go
   straight to the Play closed test?

## Claude's calls (2026-11-17, Mikkei asked for them; BloodLink left out on purpose)
Mikkei can still change any of these. Nothing below has been built yet.
1. **BIR status:** doesn't change the plan. Path A and the same disclaimers either way. Ask the
   parents when it's easy, only to know how to word the owner's own duty.
2. **Price:** **free, no paid plans for at least the first year.** Sarry has no server, so it costs
   almost nothing to run. Charging would mean registering Mikkei's own business, paying tax on that
   income, and a Play merchant account. Look again only if a real cost shows up (e.g. sync).
3. **Play account:** **personal.** An organization account needs a registered business + D-U-N-S, which
   Mikkei doesn't have. The 12-tester rule is doable (see 4).
4. **Testers:** aim for **15-20**: 3-5 real stores (family + nearby), the rest family and classmates
   with Android phones, all in one private Facebook group.
5. **Hours:** assume **~6-8 hours a week**. Then: wording pass + data safety ≈ 3-5 sessions → Play
   closed test in about 4-6 weeks → production after the 14 days if nothing serious breaks.
6. **Snap auto-sell:** **off and hidden in public builds.** Snap always shows its top 3 and the owner
   taps one. Auto-sell stays only in Sarry Dev for Mikkei's own tests. Reason: a wrong auto-sale = wrong
   stock + wrong money, and a new owner won't notice.
7. **Utang widget:** **total and number of customers only by default**; a setting "Show names on the
   widget" (off) for owners who want it. Reason: the home screen is visible to anyone at the counter.
8. **Order:** wording pass first. Then the website APK to 3-5 nearby stores **and** the Play closed test
   at the same time (the 14-day clock runs while the stores use it). Both signed with the same EAS key.

**Next task (own session):** ~~the wording pass from section 1.2 + the disclaimers from 1.4~~ built
2026-11-17 ([[Wording pass - not an official receipt]]), phone test left. Step 1 of section 4 (data
safety) built the same day: [[Data safety before going public]] (widget names off, Changing phones card,
[[Signing key and updates]]); backup password and the 2nd-phone restore test left.

Related: [[Future Roadmap]] · [[Website]] · [[Privacy policy and Data safety]] · [[Sarry Audit 2026-11-02]]
