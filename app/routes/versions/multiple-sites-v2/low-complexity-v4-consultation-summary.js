const RESPONSES = require('./low-complexity-v4-bude-consultation-responses.json');
const POLICIES = require('./low-complexity-v4-bude-marine-plan-policies.json');

module.exports = function (router) {
  // Consultation summary, on the Bude outfall pipe repair (MLA/2026/10016),
  // the same case as in MAS, so a demo of the two tallies.
  //
  // Once consultation has closed, the case officer reviews the responses and
  // writes a summary for the applicant in MAS. Marking that task complete
  // sends the summary and the full responses to the applicant. The applicant
  // reads the summary, the responses from organisations and the comments
  // from the public, and can respond to the summary before the deadline. The
  // form is under the summary. Save draft keeps what they have typed while
  // they read the responses on the other tabs.
  //
  // The applicant asks for more time offline, by contacting their case
  // officer. If the case officer extends the deadline in MAS, the new date
  // just shows here.
  //
  // The responses and comments are copied from MAS
  // (public/cdp/consultation-responses-bude.json), with Natural England
  // added as an organisation we asked for advice that did not respond, so
  // the Organisations that did not respond list shows. MAS does not have it
  // yet. Cornwall Council, which we only told about the application, has a
  // response here that MAS does not have, to show how a response we did not
  // ask for fits in. To hide it, add this to the URL
  // ?consultation-summary-notified-responded=no. The marine plan
  // policies from MAS (public/cdp/marine-plan-policies-bude.json). The rest
  // of the application is from MAS's public/cdp/*-bude.html pages. Names and
  // email addresses of the public are in the data, as MAS holds them, but
  // never shown to the applicant.
  const version = "multiple-sites-v2";
  const section = "low-complexity-v4";
  const sectionPath = `/versions/${version}/${section}`;
  const taskPath = `${sectionPath}/consultation-summary`;
  const applicationPath = `${sectionPath}/view-details/bude-outfall-pipe-repair`;

  // How many days the applicant has to respond, counted from the day the
  // summary was sent, as in MAS.
  const DAYS_TO_RESPOND = 7;

  // In MAS, consultation started 20 days before the summary was sent and
  // closed 14 days after it started. The application was submitted 43 days
  // before the summary was sent. Each response and comment is dated by its
  // day after consultation started.
  const CONSULTATION_STARTED_BEFORE_SENT = 20;
  const CONSULTATION_PERIOD = 14;
  const SUBMITTED_BEFORE_SENT = 43;

  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  // A date some days from today (negative for the past), as "16 December 2026"
  function longDate(daysFromToday) {
    const date = new Date();
    date.setDate(date.getDate() + daysFromToday);
    return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
  }

  function state(req) {
    const data = req.session.data;
    const sentDaysAgo = parseInt(data['consultation-summary-sent-days-ago'], 10) || 0;
    const extendedDays = parseInt(data['consultation-summary-extended-days'], 10) || 0;
    const responded = Boolean(data['consultation-summary-responded']);
    const daysLeft = DAYS_TO_RESPOND + extendedDays - sentDaysAgo;
    return {
      sentDaysAgo,
      extendedDays,
      responded,
      draftSaved: Boolean(data['consultation-summary-draft-saved']),
      notifiedResponded: data['consultation-summary-notified-responded'] !== 'no',
      startedOffset: -(sentDaysAgo + CONSULTATION_STARTED_BEFORE_SENT),
      sentDate: longDate(-sentDaysAgo),
      deadline: longDate(daysLeft),
      deadlinePassed: !responded && daysLeft < 0,
      canRespond: !responded && daysLeft >= 0
    };
  }

  ///////////////////////////////////////////
  // The responses and comments
  ///////////////////////////////////////////

  // MAS holds each paragraph as plain text, with no formatting
  function paragraphs(text) {
    return text.map(paragraph => ({ text: paragraph }));
  }

  // Requests for advice and application notifications, in the same order
  // as the Consultee responses grid in MAS (by organisation name)
  const ORGANISATIONS = RESPONSES.consultees
    .filter(consultee => ['Request for advice', 'Application notification'].includes(consultee.type))
    .sort((a, b) => a.name.localeCompare(b.name));

  function organisations(s) {
    return ORGANISATIONS.map(function (consultee) {
      const notified = consultee.type === 'Application notification';
      // A notified organisation's response is in unless the URL
      // hides it
      const response = notified && !s.notifiedResponded ? null : consultee.response;
      return {
        id: consultee.id,
        name: consultee.name,
        notified,
        asked: consultee.asked,
        // A response is only in if it came by the consultee closing date
        responded: Boolean(response) && consultee.day <= CONSULTATION_PERIOD,
        date: response ? longDate(s.startedOffset + consultee.day) : null,
        paragraphs: response ? paragraphs(response) : []
      };
    });
  }

  // Comments from the public, in the order they came in, without names or
  // email addresses
  function comments(s) {
    return RESPONSES.comments
      .slice()
      .sort((a, b) => a.day - b.day)
      .map(function (comment, i) {
        return {
          number: i + 1,
          date: longDate(s.startedOffset + comment.day),
          paragraphs: paragraphs(comment.text.split(/\n\n+/))
        };
      });
  }

  // The case officer's summary, as MAS sends it: plain text, one paragraph
  // per item, with no bullets or other formatting. Headings are lines of
  // their own, as the case officer typed them, so they are shown as
  // paragraphs too.
  //
  // Written the way the business intends: MMO's consideration of each
  // issue, what it intends to do and anything the applicant needs to answer,
  // without repeating the consultee advice, which the applicant can read in
  // full. Nothing is asked for as a document. It is not the summary in MAS,
  // which is shorter and ends with a date to reply by. The page gives the
  // deadline, so the case officer does not need to.
  function summary() {
    return [
      'Pollution of the bathing water and the sea',
      'The Environment Agency objects to the application until it has seen a pollution prevention plan. We agree a plan is needed. Wet concrete is being poured on a beach next to a designated bathing water, and your application does not say how flows in the pipe will be managed while the joints are open. If we grant a licence, we intend to add a condition requiring you to send us a pollution prevention plan for approval at least 4 weeks before work starts. It will need to cover surface water in the pipe, concrete and cement washout, refuelling, and where plant will be kept. We also intend to require the works to be finished before the bathing water season starts on 15 May 2027.',
      'Working hours and noise',
      'Many people who live and stay near the beach are concerned about the hydraulic breaker, especially early starts. We intend to add a condition limiting use of the breaker to 8am to 6pm on weekdays, with no weekend working, and requiring you to tell nearby residents which days it will be used at least a week ahead.',
      'Using the slipway and the beach',
      'Our Hayle coastal office, Cornwall Inshore Fisheries and Conservation Authority and several members of the public raised the shared use of the slipway and the beach. We intend to add conditions to keep the slipway clear, with a marshal when plant is moving, to keep a route open along the beach and to the Sea Pool while work is under way, and to check that no concrete or steel is left on the beach when the works are finished. We will also add an advisory to keep the slipway clear when the crab and lobster boats are launching or landing, and to put up a notice for bait diggers.',
      'Navigation',
      'The Maritime and Coastguard Agency has no objection. We intend to add conditions requiring you to tell the UK Hydrographic Office about the repaired outfall and to ask Bude Harbour Authority to issue a local notice to mariners. We do not think the lit marker post the agency recommended is needed at this height, and we are discussing this with them.',
      'Wildlife',
      'Natural England did not respond. We have considered the effect on the Hartland Point to Tintagel Marine Conservation Zone and do not think the works will affect it, as they keep off its rock features. We intend to add an advisory to avoid using the breaker around high tide while birds are roosting on the breakwater, and to keep people and plant off the breakwater.',
      'Your response',
      'In your response, please tell us where in Summerleaze car park the site compound will go, as several people asked about the level parking spaces near the slipway. You can also comment on any of the conditions and advisories above. We will take your response into account when we make our decision.'
    ];
  }

  // The applicant's reply in MAS (src/utils/recordDecision.ts), used for the
  // Commented state
  const EXAMPLE_COMMENTS = 'Thank you for the summary.\n\nWe will send the Environment Agency a pollution prevention plan by 14 December 2026. It will cover surface water, concrete and cement washout, refuelling, and where plant will be kept overnight, which is on the hardstanding above the beach.\n\nWe accept the hours of 8am to 6pm on weekdays for the hydraulic breaker and will write to residents on Summerleaze Crescent before work starts.\n\nThe site compound will be in the far corner of Summerleaze car park, away from the level spaces by the slipway. We will keep a fenced route to the Sea Pool open throughout.\n\nThe repair does not change what is discharged after heavy rain. It replaces the broken concrete casing around the existing pipe.';

  ///////////////////////////////////////////
  // The Bude application
  ///////////////////////////////////////////

  // The policy name is MAS's label without the code on the end
  const POLICY_GROUPS = POLICIES.categories.map(category => ({
    category: category.name,
    policies: category.policies.map(policy => ({
      code: policy.code,
      name: policy.label.replace(/\s*\([^)]*\)\s*$/, ''),
      info: policy.policyInfo,
      consideration: policy.consideration.join(' ')
    }))
  }));

  const POLICY_NAMES = {};
  POLICY_GROUPS.forEach(group => group.policies.forEach(policy => { POLICY_NAMES[policy.code] = policy.name; }));

  const SUPPORTING_DOCUMENTS = POLICIES.documents.map(document => ({
    filename: document.filename,
    type: document.type,
    policies: document.policies.map(link => Object.assign({ name: POLICY_NAMES[link.code] }, link))
  }));

  const DOCUMENTS_BY_POLICY = {};
  SUPPORTING_DOCUMENTS.forEach(document => {
    document.policies.forEach(link => {
      (DOCUMENTS_BY_POLICY[link.code] = DOCUMENTS_BY_POLICY[link.code] || []).push({
        filename: document.filename,
        location: link.location
      });
    });
  });

  // As the applicant entered it, from MAS. The fee and invoicing details are
  // not in MAS, so they are made up, in the same form as the Dart demo.
  const APPLICATION = {
    applicationName: 'Bude outfall pipe repair',
    reference: 'MLA/2026/10016',
    organisation: 'Atlantic Coast Utilities Ltd',
    summary: 'We are applying for a marine licence to repair the end of the surface water outfall pipe on Summerleaze Beach in Bude. Storms last winter broke up the concrete surround on the last 20 metres of the pipe, and 4 of the pipe joints are now leaking. We will break out the damaged concrete, replace the 4 joints and cast a new concrete surround in the same place and to the same size. The work will be done with a small excavator from the beach at low tide and will take about 3 weeks.',
    startAndEndDates: 'March 2027 to April 2027',
    siteLocationMethod: 'File upload',
    sites: [
      {
        name: 'Summerleaze Beach outfall, Bude',
        map: 'map-4-points.jpg',
        activities: [
          {
            typeOfActivity: 'Maintenance of existing works',
            what: 'Outfall pipe',
            description: 'Repair of the seaward 20 metres of the 900 mm concrete surface water outfall pipe that crosses Summerleaze Beach, north of the mouth of the River Neet, in the South West marine plan area. The broken concrete surround will be broken out with a hydraulic breaker on a 5 tonne tracked excavator, and 4 leaking pipe joints will be replaced with new flexible joints. A new reinforced concrete surround, 1.2 metres wide and 0.6 metres deep, will then be cast in timber shuttering in 4 lengths of about 5 metres. Each length is poured at low tide in the dry and left to set before the tide returns. This needs about 15 cubic metres of quick-setting marine concrete. Plant will reach the beach down the Summerleaze slipway, and the site compound will be in the Summerleaze car park. Broken concrete will be taken off the beach on the same tide and recycled. Sand dug out around the pipe will be put back on the same tide.',
            maximumDuration: '3 weeks',
            completionDate: 'Yes – before the Easter school holidays',
            specificMonths: 'Yes – March and April only, outside the bathing water season, which starts on 15 May. We plan to finish before the Easter school holidays, with April kept in case storms hold the work up.',
            workingHours: 'Monday to Friday, 08:00 to 17:00, within 2 hours either side of low water. Some low tides fall early in the morning, so on a few days we may need to start at 07:00.'
          }
        ],
        // MAS shows both drawings, so they are shown here too
        showDrawings: true,
        drawings: ['summerleaze-outfall-repair-general-arrangement.pdf', 'outfall-repair-schedule-of-works.pdf']
      }
    ],
    policyGroups: POLICY_GROUPS,
    supportingDocuments: SUPPORTING_DOCUMENTS,
    wfd: {
      withinOneNauticalMile: 'Yes',
      excludedActivities: 'No',
      upload: 'bude-outfall-wfd-assessment.pdf'
    },
    otherPermissions: {
      specialLegalPowers: 'No',
      harbourAuthority: 'Bude Harbour, run by Cornwall Council as the harbour authority. The harbour master has agreed the working dates and that our plant can use the Summerleaze slipway at low tide.',
      otherAuthorities: 'Environment Agency – the outfall carries surface water only, so it does not need an environmental permit. We have told the Environment Agency about the repair. Bude-Stratton Town Council – they manage Summerleaze Beach and car park, and have agreed in principle that we can use part of the car park for our site compound.',
      preApplicationConsultation: 'We have spoken to the Bude harbour master, Bude-Stratton Town Council, the RNLI lifeguard team at Summerleaze and the volunteers who run Bude Sea Pool. They asked us to keep the slipway clear for the lifeguards and to finish before the Easter school holidays, which is why we chose March. We have not had pre-application advice from Natural England.'
    },
    fee: '£1,400 (Does not include potential post-consent monitoring of up to £750)',
    invoicing: {
      addressType: 'UK',
      address: ['Unit 2, Hallworthy Business Park', 'Camelford', 'Cornwall', 'PL32 9SH'],
      fullName: 'Kerenza Hocking',
      organisation: 'Atlantic Coast Utilities Ltd',
      phone: '01840 555 0188',
      email: 'accounts@atlanticcoastutilities.co.uk',
      purchaseOrder: 'ACU-2026-0311'
    },
    withholdInformation: 'Yes',
    withholdReason: 'Commercial or industrial confidentiality reasons',
    withholdDetails: 'The contract price and our contractor’s day rates for plant and labour, shown in the schedule of works (construction drawing 2). These were agreed in a competitive tender and our contractor has asked us to keep them confidential, as they bid for other coastal works in Cornwall.'
  };

  // The application pages, as on the Dart View details page
  const APPLICATION_PAGES = [
    { slug: 'overview', text: 'Overview', heading: 'Overview' },
    { slug: 'sites', text: 'Sites and activities', heading: 'Sites and activities' },
    { slug: 'marine-plan-policies', text: 'Marine plan policies', heading: 'Marine plan policies' },
    { slug: 'water-framework-directive', text: 'Water quality', heading: 'Water Framework Directive' },
    { slug: 'other-permissions', text: 'Other permissions', heading: 'Other permissions' },
    { slug: 'fee-and-invoicing', text: 'Fees', heading: 'Fee estimate and invoicing details' },
    { slug: 'sharing', text: 'Publishing', heading: 'Sharing your application information publicly' }
  ];

  ///////////////////////////////////////////
  // Status on Submissions and the application page
  ///////////////////////////////////////////

  // Bude only shows on Submissions once its consultation summary has been
  // opened (its email, the task or the application). The task is done once
  // the applicant has responded or the deadline has passed, and the
  // application goes back to Consultation. Until then it needs action, and
  // the task is In progress once they have saved a draft.
  router.use(sectionPath, function (req, res, next) {
    const data = req.session.data;
    if (/^\/(emails\/(inbox-|sign-in-)?consultation-summary$|consultation-summary\/|view-details\/bude-)/.test(req.path)) {
      data['bude-active'] = true;
    }
    if (data['bude-active']) {
      const s = state(req);
      const done = s.responded || s.deadlinePassed;
      const derived = {
        'bude-active': true,
        'bude-status': done ? 'Consultation' : 'Action required',
        // Submissions sorts on this: attention first, then live
        'bude-status-sort': done ? '02' : '00',
        'bude-task-status': s.responded ? 'Completed' : (s.deadlinePassed ? 'Closed' : (s.draftSaved ? 'In progress' : 'Incomplete')),
        'bude-submitted-offset': -(s.sentDaysAgo + SUBMITTED_BEFORE_SENT)
      };
      // The kit copies the session into res.locals.data before this runs
      Object.keys(derived).forEach(function (key) {
        data[key] = derived[key];
        if (res.locals.data) {
          res.locals.data[key] = derived[key];
        }
      });
    }
    next();
  });

  // Puts the application where the demo needs it: the summary sent some
  // days ago (0 is today) and no response yet. Every entry point starts here.
  function seed(req, sentDaysAgo) {
    const data = req.session.data;
    data['bude-active'] = true;
    data['consultation-summary-sent-days-ago'] = sentDaysAgo;
    delete data['consultation-summary-extended-days'];
    delete data['consultation-summary-responded'];
    delete data['consultation-summary-response-date'];
    delete data['consultation-summary-comment'];
    delete data['consultation-summary-comments'];
    delete data['consultation-summary-draft-saved'];
    delete data['consultation-summary-draft-just-saved'];
  }

  ///////////////////////////////////////////
  // Application page
  ///////////////////////////////////////////

  // Back to submissions when they came from Submissions. No back link
  // when they came from anywhere else, such as signing in from the email.
  // Going round the application pages and the task keeps whichever it was.
  function applicationBackLink(req) {
    const key = 'view-details-bude-from-submissions';
    let from;
    try { from = new URL(req.get('Referer')); } catch (e) { from = null; }
    const path = from && from.hostname === req.hostname ? from.pathname : '';
    if (path === `${sectionPath}/submissions`) {
      req.session.data[key] = true;
    } else if (!path.startsWith(applicationPath) && !path.startsWith(taskPath)) {
      delete req.session.data[key];
    }
    if (!req.session.data[key]) return null;
    return { href: `${sectionPath}/submissions`, text: 'Back to submissions' };
  }

  function renderApplication(req, res, slug) {
    const pages = APPLICATION_PAGES.map((page, i) => Object.assign({}, page, {
      href: i === 0 ? applicationPath : `${applicationPath}/${page.slug}`,
      active: page.slug === slug
    }));
    res.render(`versions/${version}/${section}/view-details/bude-outfall-pipe-repair`, {
      application: Object.assign({ submittedOffset: req.session.data['bude-submitted-offset'] }, APPLICATION),
      documentsByPolicy: DOCUMENTS_BY_POLICY,
      pages,
      current: APPLICATION_PAGES.find(page => page.slug === slug),
      backLink: applicationBackLink(req)
    });
  }

  router.get(applicationPath, function (req, res) {
    renderApplication(req, res, 'overview');
  });

  APPLICATION_PAGES.slice(1).forEach(page => {
    router.get(`${applicationPath}/${page.slug}`, function (req, res) {
      renderApplication(req, res, page.slug);
    });
  });

  ///////////////////////////////////////////
  // Emails
  ///////////////////////////////////////////

  // Arriving from the Notify email resets the demo. The summary was sent
  // today, so the deadline is a week away.
  router.get(`${sectionPath}/emails/consultation-summary`, function (req, res) {
    seed(req, 0);
    res.render(`versions/${version}/${section}/emails/consultation-summary`, {
      deadline: longDate(DAYS_TO_RESPOND)
    });
  });

  // ?response=to-do | commented | no-comments | extended | deadline-passed
  // puts the demo in that state and opens the application page, so the
  // index links show the task and application statuses before going into
  // the task.
  router.get(`${taskPath}/state`, function (req, res) {
    const response = req.query.response;
    const data = req.session.data;
    if (response === 'deadline-passed') {
      seed(req, DAYS_TO_RESPOND + 3);
    } else if (response === 'extended') {
      // Sent 9 days ago, so the 7 days have run out, but the case officer
      // gave them 7 more days in MAS after they asked by email
      seed(req, 9);
      data['consultation-summary-extended-days'] = 7;
    } else {
      seed(req, response === 'to-do' ? 0 : 2);
    }

    if (response === 'commented' || response === 'no-comments') {
      data['consultation-summary-comment'] = response === 'commented' ? 'yes' : 'no';
      if (response === 'commented') {
        data['consultation-summary-comments'] = EXAMPLE_COMMENTS;
      }
      data['consultation-summary-responded'] = true;
      data['consultation-summary-response-date'] = longDate(0);
    }

    res.redirect(applicationPath);
  });

  ///////////////////////////////////////////
  // The task
  ///////////////////////////////////////////

  // Summary and your response, Consultee responses and Public comments are
  // pages of the task, with MOJ sub navigation between them. The form is on
  // Summary, under the summary.
  function taskPages(s, current) {
    return [
      { slug: 'summary', text: 'Summary and your response', href: `${taskPath}/summary` },
      { slug: 'organisations', text: `Consultee responses (${organisations(s).filter(o => o.responded).length})`, href: `${taskPath}/organisations` },
      { slug: 'public-comments', text: `Public comments (${RESPONSES.comments.length})`, href: `${taskPath}/public-comments` }
    ].map(page => Object.assign(page, { active: page.slug === current }));
  }

  function taskLocals(req, current) {
    const s = state(req);
    return Object.assign({}, s, {
      pages: taskPages(s, current),
      applicationPath,
      application: APPLICATION,
      comment: req.session.data['consultation-summary-comment'],
      comments: req.session.data['consultation-summary-comments'],
      // Their comments as paragraphs, for the record of their response.
      // Browsers send line breaks as \r\n.
      commentParagraphs: (req.session.data['consultation-summary-comments'] || '').trim().split(/\r?\n\s*\r?\n/),
      responseDate: req.session.data['consultation-summary-response-date']
    });
  }

  // Two versions, from the switcher tray: GOV.UK tabs with everything on
  // one page (the default), or separate pages with MOJ sub navigation
  // (consultation-summary-layout=pages, kept in the session by the kit).
  // The tabs version has no Save draft, as switching tabs does not leave
  // the page.
  function isTabs(req) {
    return req.session.data['consultation-summary-layout'] !== 'pages';
  }

  function organisationsLocals(s) {
    const all = organisations(s);
    return {
      // responded is the applicant's own response (taskLocals), so these
      // have names of their own
      respondedOrganisations: all.filter(o => o.responded),
      // Asked for advice and did not respond
      didNotRespond: all.filter(o => !o.responded && !o.notified),
      // Only told about the application, and did not respond
      notified: all.filter(o => !o.responded && o.notified)
    };
  }

  function renderSummary(req, res, errors) {
    const s = state(req);
    const tabs = isTabs(req);
    // The Your draft has been saved banner shows once, straight after saving
    const draftJustSaved = Boolean(req.session.data['consultation-summary-draft-just-saved']);
    delete req.session.data['consultation-summary-draft-just-saved'];
    const locals = Object.assign(taskLocals(req, 'summary'), {
      summary: summary(),
      draftJustSaved,
      tabs,
      errors: errors || {}
    });
    if (tabs) {
      Object.assign(locals, organisationsLocals(s), { publicComments: comments(s) });
    }
    res.render(`versions/${version}/${section}/consultation-summary/${tabs ? 'tabs' : 'summary'}`, locals);
  }

  router.get(`${taskPath}/summary`, function (req, res) {
    renderSummary(req, res);
  });

  // In the tabs version these are tabs on the summary page
  router.get(`${taskPath}/organisations`, function (req, res) {
    if (isTabs(req)) {
      return res.redirect('summary#organisations');
    }
    const s = state(req);
    res.render(`versions/${version}/${section}/consultation-summary/organisations`, Object.assign(taskLocals(req, 'organisations'), organisationsLocals(s)));
  });

  router.get(`${taskPath}/public-comments`, function (req, res) {
    if (isTabs(req)) {
      return res.redirect('summary#public-comments');
    }
    const s = state(req);
    res.render(`versions/${version}/${section}/consultation-summary/public-comments`, Object.assign(taskLocals(req, 'public-comments'), {
      publicComments: comments(s)
    }));
  });

  // Send response, or Save draft (action=draft). The kit has already saved
  // what they typed in the session, so a draft just needs marking as saved,
  // with no checks.
  router.post(`${taskPath}/summary-router`, function (req, res) {
    if (!state(req).canRespond) {
      return res.redirect('summary');
    }

    const data = req.session.data;
    const action = req.body.action;
    delete data.action;
    if (action === 'draft' && !isTabs(req)) {
      data['consultation-summary-draft-saved'] = true;
      data['consultation-summary-draft-just-saved'] = true;
      return res.redirect('summary');
    }

    const comment = data['consultation-summary-comment'];
    const comments = (data['consultation-summary-comments'] || '').trim();
    const errors = {};

    if (comment !== 'yes' && comment !== 'no') {
      errors.comment = 'Select yes if you have any comments on the consultation summary';
    } else if (comment === 'yes' && !comments) {
      errors.comments = 'Enter your comments';
    } else if (comment === 'yes' && comments.length > 2000) {
      errors.comments = 'Your comments must be 2,000 characters or less';
    }

    if (Object.keys(errors).length) {
      return renderSummary(req, res, errors);
    }

    if (comment === 'no') {
      delete data['consultation-summary-comments'];
    }
    delete data['consultation-summary-draft-saved'];
    data['consultation-summary-responded'] = true;
    data['consultation-summary-response-date'] = longDate(0);
    res.redirect(applicationPath);
  });
};
