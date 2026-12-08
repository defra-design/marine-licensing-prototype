## How viewing a submitted application works

- for the applicant and on the public register, split into pages with the MOJ Sub navigation

### The layout

Once an application has been submitted, the applicant and the public see it split into separate pages with an [MOJ Sub navigation](https://design-patterns.service.justice.gov.uk/components/sub-navigation/). The reference number and application name are at the top, then the Sub navigation, then the page heading. The answers are laid out in [Summary cards](https://design-system.service.gov.uk/components/summary-list/#summary-cards), with the same rows as Check answers but without Change links. Check answers stays as one long page while the applicant is still filling in the application.

Both views share these pages:

- "Overview": an "Application overview" Summary card and an "Application details" Summary card with the name, summary of the proposed works and preferred dates
- "Sites and activities": each site's name and map, its activities and any construction drawings
- "Marine plan policies": a Summary card for each policy category, with the applicant's consideration and any supporting documents for each policy, then the supporting documents themselves
- "Water quality": the Water Framework Directive answers and the assessment uploaded. The page heading spells out "Water Framework Directive"
- "Other permissions": the applicant's answers about other permissions

The applicant also gets "Fees" and "Publishing" pages (see below).

On "Sites and activities", when there's more than one site, "On this page" has links down to each site, and there's a "Back to top" link after each site. "Marine plan policies" always has "On this page" links to each category and to the supporting documents, with a "Back to top" link after each.

The "Providing the site location" Summary card from Check answers isn't on these pages. Once the application has been submitted, it doesn't matter whether the applicant uploaded a file or entered the coordinates by hand. Each site still shows its location on a map (a static image in the prototype, an interactive map in the real service).

### The documents

Every document the applicant uploaded is on the page for the section they uploaded it in. Each one is a link to download the file, showing the file format and size, for example "groynes-14-to-16-general-arrangement.pdf (PDF, 3.0MB)".

- Construction drawings: on "Sites and activities", after the activities for a site with construction works. Each drawing has its own Summary card, "Site 1 – Construction drawing 1", "Site 1 – Construction drawing 2" and so on, with a "File upload" row
- Supporting documents: on "Marine plan policies". Each document has its own Summary card, "Supporting document 1" and so on, with a "File upload" row, the type of document and the policies it supports, with where in the document each one is covered. Each policy's row in the category cards also lists the supporting documents for it
- Water Framework Directive assessment: on "Water quality", in the "Water Framework Directive assessment upload" row

### For the applicant

Applicants get to a submitted application from the Submissions page. Each application has a "View details" link in its row. In the prototype, only Dart estuary navigation buoy replacement (MLA/2026/10029) opens the split version. It shows a purple **Consultation** [Tag](https://design-system.service.gov.uk/components/tag/) in Submissions. The other applications still open the long page, and will be updated to the split version as well.

If the applicant came from Submissions, a "Back to submissions" Back link sits above the application. It stays there as they navigate between the pages, so it always goes back to Submissions. If they came from another page in the service that links to the application, for example the transfer to MCMS or reject pages, a generic "Back" link returns them there. If they came from an email or by signing in, there's no Back link.

The "Application overview" Summary card shows the type, status, reference number, who the marine licence is for and the date submitted.

"Updates and tasks" is a [Task list](https://design-system.service.gov.uk/components/task-list/) at the top of the "Overview" page, under the Sub navigation. It's only on the "Overview" page. Once an application has been submitted, this is where tasks appear when a case officer needs something from the applicant. The tasks themselves have already been designed and developed. The emails and journeys under "Email notifications and journeys" on the index page show the kinds of things that appear here.

The applicant has two more pages:

- "Fees": the fee estimate they accepted and their invoicing details
- "Publishing": whether they asked us to withhold any information from the public register, and what and why

They're only for the applicant. Fees has their invoicing details, and Publishing has the information they've asked us not to share publicly, if any.

### On the public register

Selecting an application in the list of marine licence applications opens its "Overview" page.

If they came from the application list, a "Back to marine licence applications" Back link returns them to it, with their filters kept. It stays the same as they navigate between the application's pages. If they came from an email, a QR code or a link from outside the service, there's no Back link.

Above the Sub navigation on every page, an [MOJ Ticket panel](https://design-patterns.service.justice.gov.uk/components/ticket-panel/) gives the date the consultation closes, and how many days are left when it's 7 days or fewer. It has a **Comment on this application** Button, so people can comment from whichever page they're on. The Button starts the comment journey, which is a flow of its own. The panel has a "Have your say" heading that's visually hidden, for screen readers only.

The "Application overview" Summary card shows the type, reference number, applicant, marine plan area, activity, date submitted and date published. It currently has no status row, but we may add it back in (to be confirmed).

Where we've withheld information, an [Inset text](https://design-system.service.gov.uk/components/inset-text/) component under the application name explains how it's shown. A withheld document isn't published. In some cases a redacted copy is supplied and published in its place, but not always. How redacted applications appear in the list of marine licence applications is still being discussed, in a separate ticket.

There's no "Updates and tasks", "Fees" or "Publishing" on the public register.

Apart from the applicant and consultees, anyone who looks at a submitted application will be viewing it on the public register.

### Quick note about consultees

Consultees ([consultation v3](https://marine-licensing-prototype-5b7b33ca29e1.herokuapp.com/versions/multiple-sites-v2/consultation-v3/consultations)) use the same layout, which is covered in [this comment](https://eaflood.atlassian.net/browse/ML-1720?focusedCommentId=948381) on https://eaflood.atlassian.net/browse/ML-1720.

### Demoing it

The applicant view is under "Low complexity marine licences (LCML) iteration 4" on the [prototype index page](https://marine-licensing-prototype-5b7b33ca29e1.herokuapp.com/), in the "Skip to" links:

- "[View details – Split applicants page](https://marine-licensing-prototype-5b7b33ca29e1.herokuapp.com/versions/multiple-sites-v2/low-complexity-v4/view-details/dart-estuary-navigation-buoy-replacement)" opens the "Overview" page straight away, with no Back link. It doesn't reset anything
- "Submissions page" opens Submissions with its demo data (it clears the session first). Select "View details" on MLA/2026/10029 to show the usual route in, with the Back link

The Dart application is the same one consultees see in consultation v3. Its invoicing details are made up for this page.

The public register is under "Public register" on the index page. "[Public register v1](https://marine-licensing-prototype-5b7b33ca29e1.herokuapp.com/versions/multiple-sites-v2/public-register-v1/start)" opens the GOV.UK start page, and "[Skip to marine licence applications](https://marine-licensing-prototype-5b7b33ca29e1.herokuapp.com/versions/multiple-sites-v2/public-register-v1/applications)" opens the list. No session data needs clearing first. Only 4 applications have a full example application:

- Installation of floating pontoon, Lyme Regis Harbour, Dorset
- Hayling Island groyne repairs
- Installation of floating pontoon, Teignmouth Harbour, Devon (with withheld information)
- Poole Harbour swing moorings

The others show "To follow" on "Marine plan policies", "Water quality" and "Other permissions" (placeholder content).

### Content design

#### Sub navigation labels

The pages use short labels that describe what's on each page, in plain English, so the Sub navigation doesn't wrap onto a second line, for now. This may happen in the future as more labels and sections are added but we need to be mindful of the length of the labels.

- "Water quality", not "WFD" or "Water Framework Directive": "WFD" is jargon that most applicants and members of the public won't recognise, and the full name is too long for a navigation label. "Water quality" says what the page is about. The page heading spells out "Water Framework Directive", so the formal term is still there for anyone who needs it. Consultees see "Water quality" too, so every view uses the same label.
- "Fees" and "Publishing" (applicant only):
  - "Fees" covers the fee estimate they accepted and their invoicing details.
  - "Publishing" covers whether they asked us to withhold information from the public register. We tried "Public register", but it made the Sub navigation wrap.

#### Agreed terms used on these pages

- "Reference number": matches the live exemptions service.
- "Date submitted": the same date for the applicant and MMO. "Date published" is a different, later date.
- "Activity" on the public register: the applicant journey keeps "Type of activity", where it's the question.
- "Applicant" on the public register and consultee views; "Who the marine licence is for" on the applicant's own view: the person reading their own view may be an agent.
