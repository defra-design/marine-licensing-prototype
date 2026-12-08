---
name: "flow-description"
description: "Write a Markdown Jira description of how a flow in the MPLP GOV.UK or MAS D365 prototype works, for BAs and the team. Use when asked to write up, describe or explain a prototype flow."
---

# Flow description

Writes the description that goes on a Jira design ticket, explaining how a flow in the prototype works. The main reader is the BA, who needs a clear picture of the flow and its functionality. Readers will often have the prototype open next to the ticket.

Applies to both prototypes:
- MPLP: the applicant-facing GOV.UK journey ("Get permission for marine work"), built in the GOV.UK Prototype Kit
- MAS: the D365 caseworker prototype

## Before writing

1. Work out the flow from the prototype itself (templates, routes, index page) and from the session. Describe what the prototype does, not what the code is.
2. Check GitHub too: the merged pull requests for the flow (their descriptions and comments), the commit history of its routes and pages, and the notes in the code. They record decisions and changes the pages alone don't explain, such as what an ADR asked for and where the design departs from it.
3. If anything about the flow is unclear or can't be confirmed from the prototype, ask before writing. Don't fill gaps with assumptions. This covers entry points, branches, what changes on return visits, and what is placeholder.
4. Also ask Tom wherever there's a gap, or where it looks like a decision was made but no reason is recorded: where a new tab or task sits, why a status is used, why a field was added or dropped, what happens for other users. His answers go into the write-up. Put all the questions together in one message before writing, rather than writing around the gaps.

## Register

- Plain English, but call things by their proper names. Name design system components exactly as the design system does.
  - GOV.UK: Inset text, Notification banner, Details, Warning text, Button, Back link, Task list, Summary list, Summary card, Tag (give the colour, for example "an orange Rejected Tag"), Error summary, Error message, Panel, Radios, Checkboxes, Character count, Text input, Service navigation.
  - MOJ Design System: Filter (in the Filter a list pattern), Ticket panel, Sub navigation, Timeline, Button menu. Say "MOJ" the first time, for example "the MOJ Filter".
  - D365: command bar, form, tab, section, subgrid, business process flow, timeline, quick view form, view, lookup, notification (MessageBar), dialog. Name the native construct, not the Fluent UI component. Say when a section is CDP data shown in an iframe.
- Use the component's name, never a description of it: "Details", not "an expander"; "Summary card", not "a card"; "Ticket panel", not "a highlighted box". Patterns too: "Check answers", "Confirm an email address".
- Link each GOV.UK or MOJ component and pattern to its page in the design system the first time it's named, as a Markdown link on the name, for example "a [Details](https://design-system.service.gov.uk/components/details/) component". Only link what the page actually uses, and check each link loads.
- Don't link the everyday components and patterns everyone knows. Name them but leave them unlinked: Button, Checkboxes, Radios, Back link, Textarea, Text input, Error summary, Error message and Check answers. Do link Service navigation.
- Link pages outside the prototype that the flow comes from or goes to by their real URL, in the same way. For example "the [GOV.UK start page](https://www.gov.uk/check-marine-licence-register)".
- Name task list statuses, Tag labels and button labels as they appear (Completed, Not yet started, Create new application).
- Not technical. No routes, session variables, file names, field IDs or how the code works.
- Concise. No filler, no restating the same point.
- Describe behaviour, not content. The content designer writes their own comment on the ticket covering the words: hints, body copy, email wording, terminology and why words were chosen. So don't describe or summarise those. Quote a page heading, section heading, Button or link label only to say where something is or what an action does. For emails, say when each one is sent and what its links do, not what it says.
- Say when content is placeholder. A demo case's own data (its dates, its consultees) isn't placeholder: frame it as the example ("In this case, the consultation started on...").
- Note where the prototype differs from the real service, in brackets. For example: "(in reality there will be the choice between that and One Login)".
- MAS: don't name how D365 will build something behind the scenes (business rule, Power Automate flow, calculated column, form script). That's for the developers. If it matters, say what the real system will do, for example "by showing and hiding sections (or fields)".
- UK English. No em dashes.

## Reasoning

Only explain why a design decision was made if Tom has given the reasoning in the session or it is recorded in a pull request, commit or code note (an MVP constraint, a Design System guideline, a research finding, an earlier version that was dropped). When an earlier version was dropped, say what it had and where that was decided ("On the first iteration the caseworker could... but in the UCD collab it was decided..."). Never infer or invent a rationale. If a decision looks like it needs explaining and no reason has been given, ask.

## Structure

- Title line: "How the [flow name] works". If the write-up covers one version or variant, add a short second line saying which, starting with "- " (for example "- without the 'Needs fixing' statuses").
- Then sections in the order the user moves through the flow, each with a short sentence-case heading on its own line ("Getting the notification", "Signing in", "The task list").
- Each section is one or two short paragraphs. Use a bulleted list only for a genuine list, such as the sections on a page and what each one covers, or what the user selected.
- Cover:
  - how the user gets into the flow
  - each page or screen and what's on it, naming the components
  - what each action does and where it goes, including when there is no confirmation step
  - what's in and out of scope where it affects the behaviour ("Nothing tracks whether they've fixed the issues")
  - what changes on a return visit, or after an action has been taken
  - edge cases (deleting, going back, coming in from another route)
  - what the user sees afterwards (for example, how it shows in Submissions)
  - what it means for other users, such as the consultee or applicant (notifications, what changes on their side). Ask if it isn't in the prototype
- Always end with a "Demoing it" section: which index page links open the flow (named as they appear on the index page, each linked to its page in the team prototype rather than written out as a URL), whether session data needs clearing first, what state carries over between runs, and anything that resets it. Link "prototype index page" to the team prototype: for MPLP "the [prototype index page](https://marine-licensing-prototype-5b7b33ca29e1.herokuapp.com/)", for MAS "the [prototype index page](https://mmo-mas-c16c974de81a.herokuapp.com/)". Link a case reference or design exploration page to its page in the team prototype the first time it's named, for example "[MLA/2026/10006](https://mmo-mas-c16c974de81a.herokuapp.com/receive-assess/cases/MLA%2F2026%2F10006)". When it mentions the "Page versions" panel, say how to open it: "The "Page versions" panel, opened from the grey triangle button in the bottom right corner of the screen, lets you:".
- If an alternative version exists and is parked, say so in one line at the very end.

## Output

Formatted Markdown straight in the chat, not in a code block, with a `---` line above and below so it's easy to copy:
- `##` for the title and `###` for each section heading
- bold for buttons, statuses and Tag labels (**Send comment**, **Completed**)
- quotes for page headings, section headings and link text ("Your details")
- Markdown links for components, patterns and outside pages
- "- " for bullets

The example below shows the tone and level of detail. Its plain-text layout is from before this change: use the Markdown format above.

## Saving it to the repo

Also save the write-up as a Markdown file in `docs/flows/` in the prototype's repo, so the developer-ticket skill and the BAs can read it alongside the code. Name it after the section and flow, for example `docs/flows/consultation-v3-view-application.md`. Use the same Markdown as the chat version, without the `---` lines.

Keep the file in step with the chat version: when Tom asks for changes, update both. If he says he's edited it in Jira and pastes it back, replace the file with his version. Don't commit unless Tom asks.

## Example

This is the standard to match for tone, level of detail and component naming.

```
How the reject application task works
- without the 'Needs fixing' statuses

Getting the notification
The case officer has reviewed the application and rejected it. When they did that in Dynamics 365, they selected the sections with problems and wrote a note explaining what's wrong. The applicant gets a short Notify email saying their marine licence application has been rejected, with a link to sign in. The email doesn't say why it was rejected. They have to sign in to see that.

Signing in
The link goes to the Government Gateway sign-in page (in reality there will be the choice between that and One Login). Signing in takes them straight to the rejection page for that application.

The rejection page
The page is headed "Your application has been rejected", with the application name above it. It gives the date the application was reviewed and rejected. It also tells them straight away that they can fix the issues and submit a new application without starting from a blank one.

Under "Why your application was rejected", an Inset text component plays back what the case officer entered (placeholder content). First comes a bulleted list of the sections they selected: "Site location", "Water Framework Directive assessment" and "Marine plan policies". Then come their notes:

- the site location is within 1 nautical mile of the coast, but no Water Framework Directive assessment was uploaded
- the applicant answered "Not applicable" for the South Aggregates 4 (S-AGG-4) marine plan policy, but it does apply to their application

The rest of the page covers what happens next:

- "What you will be charged": they'll be invoiced for the review so far, and a new application is charged separately
- "How to submit a new application": we copy all their answers and documents into a new application. Most sections will show as completed, and the fee estimate will show as not yet started. The issues to fix are listed at the top. They need to fix those sections, accept the new fee estimate and submit. They should check every section, because fixing one may affect another
- "If you decide not to submit a new application": they don't need to do anything, but they'll still get an invoice

The page ends with a Create new application Button and a "View your original application" link.

Creating the new application
Clicking Create new application goes straight to the task list of a new application, with no confirmation page in between. It's a draft with everything copied across, and nothing is sent until the applicant chooses to send it.

The task list
Above the heading is a Notification banner, the standard blue one with the title "Important". Inside it, under "What you need to fix", are the same sections and notes from the case officer, so the applicant has them to hand while they work.

In the Task list, every section shows Completed because the answers were copied across, except Fee estimate, which shows Not yet started because a new application needs a new estimate. There are no statuses marking the sections the case officer flagged. The banner is the only place the issues appear.

That's deliberate for the MVP. The case officer selects which section has a problem, not the exact page it's on. Marking the right sections with the 'Needs fixing' status, and clearing those statuses at the right moment, would need case officers to pinpoint each page, and that isn't MVP. An earlier version also showed the reasons on every page in the affected sections. It clashed with the Error summary and Error message styling and looked like another error, so the reasons now appear only here and on the rejection page. We're testing this with users to see how it lands.

We chose the Notification banner because the Design System says it's for "telling the user about something that affects them in particular". The rejection is specific to this applicant, and it isn't about the task list's own content.

Fixing the sections
In the demo, the copied answers match what the case officer found. The Water Framework Directive question opens with "No" selected for being within one nautical mile, and the South Aggregates 4 (S-AGG-4) policy page has "Not applicable" in the answer box.

The applicant can fix whatever they need in any order. Nothing tracks whether they've fixed the issues. They're trusted to work through the banner.

Sending the new application
Because everything else is already complete, the only task left is the fee estimate. Once it's accepted, the "Check and send your application" Button appears and the applicant can send it.

Coming back to the rejection page
The rejection page stays the same page however the applicant gets back to it: the browser's back button, signing in again from the email, or "View details" on the rejected application in Submissions.

The one thing that changes is the bottom of the page. The Create new application Button is replaced by an Inset text component saying "We created a new draft application for you on [date]" and "View it in Submissions", with a link to the Submissions page. That stops a second application being created by mistake and tells them where the first one is. If they arrived from Submissions, there's also a Back link to return there.

If the applicant deletes the new draft in Submissions, the Button comes back, so they can create another.

Afterwards
In Submissions, the original application shows an orange Rejected Tag. The new application is a separate row: a blue Draft Tag with Continue and Delete links, then a green Submitted Tag once it's sent.

"View your original application" opens a read-only record of what was submitted, laid out in Summary cards. Its overview shows the Rejected status, the dates it was submitted and rejected, and the case officer's reasons. Once a new application exists, it also shows when that was created, with a link to Submissions. Further down, the original answers show what the case officer was looking at, including "Not applicable" for South Aggregates 4.

Demoing it
Under "Reject application" in the Email notifications and journeys section of the prototype index page, "Reject application v2" opens the email and "Reject inbox v2" opens the inbox. Neither link resets anything, so clear the session data first to start with the Create new application Button showing. After that, the page stays in whatever state it was left in, so you can create the application, sign back in from the email, and show the Inset text version.

The "Start as" and "Skip to" links on the index page clear the reject journey, so the banner doesn't carry over into other demos.

The version that marked the flagged sections with Needs fixing statuses is parked separately, in case it's needed later.
```