const mppV3Documents = require('./low-complexity-v4-marine-plan-policies-v3-documents.js');

module.exports = function (router) {
  // Low complexity v2 routes
  const version = "multiple-sites-v2";
  const section = "low-complexity-v4";

  // Marine plan policy counts - keep session up to date on every v2 request so start page
  // shows correct (N) and status even when served by kit auto-routing
  const MARINE_PLAN_POLICY_KEYS = [
    's-bio-1', 's-bio-2', 's-bio-3', 's-bio-4', 's-dist-1', 's-nis-1', 's-ml-1', 's-ml-2',
    's-uwn-1', 's-uwn-2', 's-wq-1', 's-wq-2', 's-cc-1', 's-cc-2', 's-cc-3', 's-cc-4', 's-co-1',
    's-agg-4', 's-aq-2', 's-cab-1', 's-cab-2', 's-dd-2', 's-inf-1', 's-ps-1', 's-ren-1',
    's-acc-1', 's-acc-2', 's-fish-1', 's-fish-2', 's-fish-4', 's-emp-1', 's-emp-2',
    's-her-1', 's-soc-1', 's-scp-1', 's-tr-1', 's-tr-2'
  ];
  const MARINE_PLAN_POLICIES_TOTAL = MARINE_PLAN_POLICY_KEYS.length;

  // Link text for an uploaded file, the GOV.UK way: the filename, then its
  // file type and size in brackets, e.g. "WFD.doc (DOC, 1.2MB)". The size is
  // made up from the filename so it stays the same every time.
  function fileLinkText(filename) {
    if (!filename) return filename;
    const kb = 180 + [...filename].reduce((total, c) => (total * 31 + c.charCodeAt(0)) % 4000, 7);
    const size = kb >= 1000 ? `${(kb / 1024).toFixed(1)}MB` : `${kb}KB`;
    return `${filename} (${filename.split('.').pop().toUpperCase()}, ${size})`;
  }

  router.use(`/versions/${version}/${section}`, function (req, res, next) {
    res.locals.fileLinkText = fileLinkText;
    next();
  });

  // Consultation v2 and v3 "Applicant and consultee" version. When it is
  // switched on in that consultation's tray and you come here from its
  // consultations journey, the v4 pages add a Consultations tab and tile
  // (linking back to the same consultation version), and show Natural
  // England as the organisation. Arriving from anywhere else (the index,
  // the emails, a typed URL) gives LCML v4 exactly as it always was. Moving
  // between v4 pages keeps whichever journey you were in.
  router.use(`/versions/${version}/${section}`, function (req, res, next) {
    const data = req.session.data;
    const from = (req.get('Referer') || '').replace(/^https?:\/\/[^/]+/, '');
    const fromConsultation = ['consultation-v2', 'consultation-v3']
      .find(name => from.startsWith(`/versions/${version}/${name}/`));
    if (fromConsultation) {
      data['lcml-v4-consultation-journey'] = fromConsultation;
    } else if (!from.startsWith(`/versions/${version}/${section}/`)) {
      delete data['lcml-v4-consultation-journey'];
    }
    // Tidy up the key used before v3 was linked
    delete data['consultation-v2-in-journey'];
    const consultation = data['lcml-v4-consultation-journey'];
    const roles = consultation ? data[`${consultation}-roles`] : null;
    const consultationQuery = consultation ? (data[`${consultation}-version-query`] || '') : '';
    res.locals.bothRoles = ['both', 'both-empty'].includes(roles);
    // "Applicant and consultee – no submissions": the Submissions page has
    // nothing on it, so it shows the empty message instead of the table
    res.locals.noSubmissions = res.locals.bothRoles && roles === 'both-empty';
    if (res.locals.bothRoles) {
      res.locals.consultationsUrl = `/versions/${version}/${consultation}/consultations${consultationQuery}`;
      // The submissions page matches the consultations page width: wide
      // unless the tray has it on standard width (?layout=standard)
      res.locals.consultationWide = !/[?&]layout=standard(&|$)/.test(consultationQuery);
      // Display only: res.locals.data is a copy, so the session keeps the
      // applicant organisation for the usual v4 journeys
      if (res.locals.data) {
        res.locals.data['organisation-name'] = 'Natural England';
      }
    }
    next();
  });

  router.use(function (req, res, next) {
    if (req.path.indexOf('low-complexity-v4') !== -1) {
      // User testing variants. Journey 4 on /user-testing-links opens the reject
      // inbox with ?ut=4, matching its journey number, so the scenario name is
      // not in the link. ?ut=2 (withhold) and ?ut=3 (site notice) are from an
      // earlier round of testing. The number is kept for the rest of the
      // journey. Opening an inbox without it, such as from /index, switches
      // the variants off again so those links behave as they always did.
      if (/\/emails\/inbox-[^/]+$/.test(req.path)) {
        if (['2', '3', '4'].includes(req.query.ut)) {
          req.session.data['ut'] = req.query.ut;
        } else {
          delete req.session.data['ut'];
        }
        if (res.locals.data) {
          res.locals.data['ut'] = req.session.data['ut'];
        }
      }

      // Dawlish only shows on Submissions once a Dawlish scenario has been
      // opened (its emails, tasks or view details) or a user testing journey
      // is running, so the general /index links do not show it.
      if (/\/(emails\/(inbox-)?(withhold-information|site-notice(-resubmit)?|consultation-summary(-info)?)$|withhold-information\/|site-notice\/|consultation-summary\/|view-details\/dawlish-)/.test(req.path)) {
        req.session.data['dawlish-active'] = true;
        if (res.locals.data) {
          res.locals.data['dawlish-active'] = true;
        }
      }

      // v1 MPP counts
      let completedCount = 0;
      for (const key of MARINE_PLAN_POLICY_KEYS) {
        if (req.session.data['marine-plan-policy-' + key + '-completed']) {
          completedCount++;
        }
      }
      req.session.data['marine-plan-policies-completed-count'] = completedCount;
      req.session.data['marine-plan-policies-not-started-count'] = MARINE_PLAN_POLICIES_TOTAL - completedCount;

      // v2 MPP counts
      let completedCountV2 = 0;
      for (const key of MARINE_PLAN_POLICY_KEYS) {
        if (req.session.data['marine-plan-policy-v2-' + key + '-completed']) {
          completedCountV2++;
        }
      }
      req.session.data['marine-plan-policies-v2-completed-count'] = completedCountV2;
      req.session.data['marine-plan-policies-v2-not-started-count'] = MARINE_PLAN_POLICIES_TOTAL - completedCountV2;

      // v3 MPP counts
      let completedCountV3 = 0;
      for (const key of MARINE_PLAN_POLICY_KEYS) {
        if (req.session.data['marine-plan-policy-v3-' + key + '-completed']) {
          completedCountV3++;
        }
      }
      req.session.data['marine-plan-policies-v3-completed-count'] = completedCountV3;
      req.session.data['marine-plan-policies-v3-not-started-count'] = MARINE_PLAN_POLICIES_TOTAL - completedCountV3;

      // v3 MPP supporting documents – flagged policies, linked documents and status
      res.locals.mppV3 = mppV3Documents.summarise(req.session.data);

      // Dawlish has one outstanding task at a time. The withholding
      // information notification goes out when the case officer starts
      // assessing; the site notice only comes later, once the consultation
      // period opens. The two never overlap, so a single stage decides which
      // task the applicant sees and what the application status is. Whichever
      // Notify email they arrive on sets it; withholding is the default so
      // landing cold behaves as it always did.
      //
      // site-notice-resubmit comes after the site notice evidence has been
      // sent and the case officer has rejected some of the photographs.
      //
      // consultation-summary comes once consultation has closed and the case
      // officer has sent the applicant a summary of the advice and public
      // comments. Responding is optional, so the task is done once they have
      // responded or the deadline has passed. In the information only version
      // (consultation-summary-info) there is nothing to respond to, so it is
      // done once they mark it as read, as with withholding information.
      const stage = req.session.data['dawlish-stage'] || 'withhold';
      req.session.data['dawlish-stage'] = stage;

      let stageTaskDone = Boolean(req.session.data['withhold-information-read']);
      if (stage === 'site-notice') {
        stageTaskDone = Boolean(req.session.data['site-notice-sent']);
      } else if (stage === 'site-notice-resubmit') {
        stageTaskDone = Boolean(req.session.data['site-notice-resubmit-sent']);
      } else if (stage === 'consultation-summary' && req.session.data['consultation-summary-info']) {
        stageTaskDone = Boolean(req.session.data['consultation-summary-read']);
      } else if (stage === 'consultation-summary') {
        stageTaskDone = Boolean(req.session.data['consultation-summary-responded']) ||
          (parseInt(req.session.data['consultation-summary-sent-days-ago'], 10) || 0) > CONSULTATION_SUMMARY_DAYS_TO_COMMENT;
      }

      // Reading the withholding information notification puts the application
      // back to Assessment in progress. Once site notice evidence is in (first time or
      // resubmitted) the application moves on to consultation instead. The
      // consultation summary works the same way: once the applicant has
      // responded, or the deadline has passed, it goes back to Consultation.
      //
      // In user testing journey 4 (reject) Dawlish is not part of the scenario,
      // so it shows as being assessed with nothing for the applicant to do.
      let dawlishStatus = 'Action required';
      if (req.session.data['withdrawn-dawlish'] === 'true') {
        dawlishStatus = 'Withdrawn';
      } else if (req.session.data['ut'] === '4') {
        dawlishStatus = 'Assessment in progress';
      } else if (stageTaskDone) {
        dawlishStatus = stage === 'withhold' ? 'Assessment in progress' : 'Consultation';
      }

      // Submissions sorts on this, not the tag text: attention first, then
      // live, then closed. Consultation is still with us, so it sits with
      // Assessment in progress.
      let dawlishStatusSort = '00';
      if (dawlishStatus === 'Withdrawn') {
        dawlishStatusSort = '08';
      } else if (dawlishStatus === 'Assessment in progress' || dawlishStatus === 'Consultation') {
        dawlishStatusSort = '02';
      }

      // The kit copies the session into res.locals.data before this middleware
      // runs, so anything derived here has to be written to both. Session only
      // and the page renders a request behind.
      const derived = {
        'dawlish-stage': stage,
        'dawlish-status': dawlishStatus,
        'dawlish-status-sort': dawlishStatusSort
      };

      Object.keys(derived).forEach(function (key) {
        req.session.data[key] = derived[key];
        if (res.locals.data) {
          res.locals.data[key] = derived[key];
        }
      });
    }
    next();
  });

  // Dawlish View details: no back link when they arrive from signing in
  // from an email, as there is nowhere in the service to go back to. Going
  // into a task (withholding information, site notice, consultation
  // summary) and back keeps it
  // hidden. Arriving from anywhere else shows it again.
  router.get(`/versions/${version}/${section}/view-details/dawlish-harbour-pontoon`, function (req, res, next) {
    const key = 'dawlish-view-details-from-sign-in';
    let from;
    try { from = new URL(req.get('Referer')); } catch (e) { from = null; }
    const path = from && from.hostname === req.hostname ? from.pathname : '';
    if (path.includes('/emails/sign-in-')) {
      req.session.data[key] = true;
    } else if (!/\/(withhold-information|site-notice|consultation-summary)\//.test(path) && path !== req.path) {
      delete req.session.data[key];
    }
    res.locals.hideBackLink = Boolean(req.session.data[key]);
    next();
  });

  // Dawlish was renamed from Dawlish sea defence extension – keep the old
  // address working.
  router.get(`/versions/${version}/${section}/view-details/dawlish-sea-defence-extension`, function (req, res) {
    res.redirect('dawlish-harbour-pontoon');
  });

  // Clears the site notice tasks back to their starting state. Every Notify
  // email entry point calls this so each demo starts from a clean task list.
  // The stage itself is set by the entry point, not here.
  // How many days the applicant has to comment on the consultation summary,
  // counted from the day it was sent.
  const CONSULTATION_SUMMARY_DAYS_TO_COMMENT = 7;

  function resetSiteNotice(req) {
    delete req.session.data['site-notice-locations'];
    delete req.session.data['site-notice-sent'];
    delete req.session.data['site-notice-sent-date'];
    delete req.session.data['site-notice-multiple-sites'];
    delete req.session.data['site-notice-resubmit-locations'];
    delete req.session.data['site-notice-resubmit-sent'];
  }

  ///////////////////////////////////////////
  // Project name start page
  ///////////////////////////////////////////

  router.get(`/versions/${version}/${section}/application-name-start`, function (req, res) {
    // Clear error flags when navigating to the page
    req.session.data['errorthispage'] = "false";
    req.session.data['errortypeone'] = "false";
    res.render(`versions/${version}/${section}/application-name-start`);
  });

  // Project name start router (POST)
  router.post(`/versions/${version}/${section}/application-name-start-router`, function (req, res) {
    // Clear error flags
    req.session.data['errorthispage'] = "false";
    req.session.data['errortypeone'] = "false";

    // Get the project name value
    const projectName = req.session.data['low-complexity-project-name-text-input'];

    // Validate: check if project name is empty or undefined
    if (!projectName || projectName.trim() === '') {
      // Set error flags
      req.session.data['errorthispage'] = "true";
      req.session.data['errortypeone'] = "true";
      
      // Redirect back to the same page with errors
      res.redirect('application-name-start');
    } else {
      // Check if we need to return to check answers
      if (req.session.data['camefromcheckanswers'] === 'true') {
        req.session.data['camefromcheckanswers'] = false;
        res.redirect('check-your-answers');
      } else {
        // Validation passed - initialize draft application tracking
        req.session.data['low-complexity-application-status'] = 'draft';
        req.session.data['low-complexity-application-reference'] = '-';
        
        // Redirect to next page
        res.redirect('marine-licence-start-page');
      }
    }
  });

  ///////////////////////////////////////////
  // Marine licence start page (task list)
  ///////////////////////////////////////////
  router.get(`/versions/${version}/${section}/marine-licence-start-page`, function (req, res) {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    if (req.query['mpp-policies-loaded'] === 'true') {
      req.session.data['mpp-load-outcome'] = 'success';
      delete req.session.data['mpp-policies-loaded'];
      // Redirect so the task list reads updated session data (file store snapshot issue)
      return res.redirect(`/versions/${version}/${section}/marine-licence-start-page`);
    }
    res.render(`versions/${version}/${section}/marine-licence-start-page`);
  });

  router.get(`/versions/${version}/${section}/mpp-policies-recovered`, function (req, res) {
    req.session.data['mpp-load-outcome'] = 'timeout-recovered';
    delete req.session.data['mpp-policies-loaded'];
    res.redirect(`/versions/${version}/${section}/marine-licence-start-page`);
  });

  router.get(`/versions/${version}/${section}/loading-marine-plan-policies`, function (req, res) {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.render(`versions/${version}/${section}/loading-marine-plan-policies`);
  });

  router.get(`/versions/${version}/${section}/loading-marine-plan-policies-retry`, function (req, res) {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    req.session.data['mpp-load-outcome'] = 'success';
    res.render(`versions/${version}/${section}/loading-marine-plan-policies-retry`);
  });

  // Project name page (accessible from task list)
  router.get(`/versions/${version}/${section}/application-name`, function (req, res) {
    // Clear error flags when navigating to the page
    req.session.data['errorthispage'] = "false";
    req.session.data['errortypeone'] = "false";
    
    // Capture the query parameter if coming from check answers
    if (req.query.camefromcheckanswers === 'true') {
      req.session.data['camefromcheckanswers'] = 'true';
    }
    
    res.render(`versions/${version}/${section}/application-name`);
  });

  ///////////////////////////////////////////
  // Project details section
  ///////////////////////////////////////////

  // Project details index page
  router.get(`/versions/${version}/${section}/project-details`, function (req, res) {
    res.render(`versions/${version}/${section}/project-details/index`);
  });

  // Project background page
  router.get(`/versions/${version}/${section}/project-details/proposed-works-summary`, function (req, res) {
    // Clear error flags when navigating to the page
    req.session.data['errorthispage'] = "false";
    req.session.data['errortypeone'] = "false";
    
    // Capture the query parameter if coming from check answers
    if (req.query.camefromcheckanswers === 'true') {
      req.session.data['camefromcheckanswers'] = 'true';
    }
    
    res.render(`versions/${version}/${section}/project-details/proposed-works-summary`);
  });

  // Project background router (POST)
  router.post(`/versions/${version}/${section}/project-details/proposed-works-summary-router`, function (req, res) {
    // Clear error flags
    req.session.data['errorthispage'] = "false";
    req.session.data['errortypeone'] = "false";

    // Get the project background value
    const projectBackground = req.session.data['low-complexity-project-background'];

    // Validate: check if project background is empty or undefined
    if (!projectBackground || projectBackground.trim() === '') {
      // Set error flags
      req.session.data['errorthispage'] = "true";
      req.session.data['errortypeone'] = "true";
      
      // Redirect back to the same page with errors
      res.redirect('proposed-works-summary');
    } else {
      // Validation passed - set completion flag
      req.session.data['low-complexity-project-background-completed'] = true;
      
      // Check if we need to return to check answers
      if (req.session.data['camefromcheckanswers'] === 'true') {
        req.session.data['camefromcheckanswers'] = false;
        res.redirect('../check-your-answers');
      } else {
        res.redirect('../marine-licence-start-page');
      }
    }
  });

  // Start and end dates page (licence preferred dates – month and year only)
  router.get(`/versions/${version}/${section}/project-details/start-and-end-dates`, function (req, res) {
    // Clear error flags when navigating to the page
    req.session.data['errorthispage'] = "false";
    req.session.data['errortypeone'] = "false";
    req.session.data['errortypetwo'] = "false";
    
    // Capture the query parameter if coming from check answers
    if (req.query.camefromcheckanswers === 'true') {
      req.session.data['camefromcheckanswers'] = 'true';
    }
    
    res.render(`versions/${version}/${section}/project-details/start-and-end-dates`);
  });

  // Start and end dates router (POST) – validates month and year only
  router.post(`/versions/${version}/${section}/project-details/start-and-end-dates-router`, function (req, res) {
    // Clear error flags
    req.session.data['errorthispage'] = "false";
    req.session.data['errortypeone'] = "false";
    req.session.data['errortypetwo'] = "false";

    const startMonth = req.session.data['start-date-month'];
    const startYear = req.session.data['start-date-year'];
    const endMonth = req.session.data['end-date-month'];
    const endYear = req.session.data['end-date-year'];

    let hasError = false;

    if (!startMonth || startMonth.trim() === '' || !startYear || startYear.trim() === '') {
      req.session.data['errorthispage'] = "true";
      req.session.data['errortypeone'] = "true";
      hasError = true;
    }

    if (!endMonth || endMonth.trim() === '' || !endYear || endYear.trim() === '') {
      req.session.data['errorthispage'] = "true";
      req.session.data['errortypetwo'] = "true";
      hasError = true;
    }

    if (hasError) {
      res.redirect('start-and-end-dates');
    } else {
      req.session.data['low-complexity-dates-completed'] = true;
      
      if (req.session.data['camefromcheckanswers'] === 'true') {
        req.session.data['camefromcheckanswers'] = false;
        res.redirect('../check-your-answers');
      } else {
        res.redirect('../marine-licence-start-page');
      }
    }
  });

  ///////////////////////////////////////////
  // Other permissions section
  ///////////////////////////////////////////

  // Other permissions index page
  router.get(`/versions/${version}/${section}/other-permissions`, function (req, res) {
    res.render(`versions/${version}/${section}/other-permissions/index`);
  });

  // Harbour authority page
  router.get(`/versions/${version}/${section}/other-permissions/harbour-authority`, function (req, res) {
    // Clear error flags when navigating to the page
    req.session.data['errorthispage'] = "false";
    req.session.data['errortypeone'] = "false";
    req.session.data['errortypetwo'] = "false";
    
    // Capture the query parameter if coming from check answers
    if (req.query.camefromcheckanswers === 'true') {
      req.session.data['camefromcheckanswers'] = 'true';
    }
    
    res.render(`versions/${version}/${section}/other-permissions/harbour-authority`);
  });

  // Harbour authority router (POST)
  router.post(`/versions/${version}/${section}/other-permissions/harbour-authority-router`, function (req, res) {
    // Clear error flags
    req.session.data['errorthispage'] = "false";
    req.session.data['errortypeone'] = "false";
    req.session.data['errortypetwo'] = "false";

    // Get the radio value
    const harbourAuthority = req.session.data['low-complexity-harbour-authority'];
    const harbourAuthorityDetails = req.session.data['low-complexity-harbour-authority-details'];

    // If "No" is selected, clear the textarea data
    if (harbourAuthority === 'No') {
      delete req.session.data['low-complexity-harbour-authority-details'];
    }

    // Validate: check if radio is selected
    if (!harbourAuthority) {
      // Set error flags
      req.session.data['errorthispage'] = "true";
      req.session.data['errortypeone'] = "true";
      
      // Redirect back to the same page with errors
      res.redirect('harbour-authority');
    } else if (harbourAuthority === 'Yes' && (!harbourAuthorityDetails || harbourAuthorityDetails.trim() === '')) {
      // If Yes is selected, check if textarea has content
      req.session.data['errorthispage'] = "true";
      req.session.data['errortypetwo'] = "true";
      
      // Redirect back to the same page with errors
      res.redirect('harbour-authority');
    } else {
      // Validation passed - set completion flag
      req.session.data['low-complexity-harbour-authority-completed'] = true;
      
      // Check if we need to return to check answers
      if (req.session.data['camefromcheckanswers'] === 'true') {
        req.session.data['camefromcheckanswers'] = false;
        res.redirect('../check-your-answers#other-permissions');
      } else {
        res.redirect('../marine-licence-start-page');
      }
    }
  });

  // Special legal powers page (organisation users only)
  router.get(`/versions/${version}/${section}/other-permissions/special-legal-powers`, function (req, res) {
    if (req.session.data['user_type'] !== 'organisation') {
      return res.redirect('../marine-licence-start-page');
    }
    // Clear error flags when navigating to the page
    req.session.data['errorthispage'] = "false";
    req.session.data['errortypeone'] = "false";
    req.session.data['errortypetwo'] = "false";
    
    // Capture the query parameter if coming from check answers
    if (req.query.camefromcheckanswers === 'true') {
      req.session.data['camefromcheckanswers'] = 'true';
    }
    
    res.render(`versions/${version}/${section}/other-permissions/special-legal-powers`);
  });

  // Special legal powers router (POST) (organisation users only)
  router.post(`/versions/${version}/${section}/other-permissions/special-legal-powers-router`, function (req, res) {
    if (req.session.data['user_type'] !== 'organisation') {
      return res.redirect('../marine-licence-start-page');
    }
    // Clear error flags
    req.session.data['errorthispage'] = "false";
    req.session.data['errortypeone'] = "false";
    req.session.data['errortypetwo'] = "false";

    // Get the radio value
    const specialLegalPowers = req.session.data['low-complexity-special-legal-powers'];
    const specialLegalPowersDetails = req.session.data['low-complexity-special-legal-powers-details'];

    // If "No" is selected, clear the textarea data
    if (specialLegalPowers === 'No') {
      delete req.session.data['low-complexity-special-legal-powers-details'];
    }

    // Validate: check if radio is selected
    if (!specialLegalPowers) {
      // Set error flags
      req.session.data['errorthispage'] = "true";
      req.session.data['errortypeone'] = "true";
      
      // Redirect back to the same page with errors
      res.redirect('special-legal-powers');
    } else if (specialLegalPowers === 'Yes' && (!specialLegalPowersDetails || specialLegalPowersDetails.trim() === '')) {
      // If Yes is selected, check if textarea has content
      req.session.data['errorthispage'] = "true";
      req.session.data['errortypetwo'] = "true";
      
      // Redirect back to the same page with errors
      res.redirect('special-legal-powers');
    } else {
      // Validation passed - set completion flag
      req.session.data['low-complexity-special-legal-powers-completed'] = true;
      
      // Check if we need to return to check answers
      if (req.session.data['camefromcheckanswers'] === 'true') {
        req.session.data['camefromcheckanswers'] = false;
        res.redirect('../check-your-answers#other-permissions');
      } else {
        res.redirect('../marine-licence-start-page');
      }
    }
  });

  // Other authorities page
  router.get(`/versions/${version}/${section}/other-permissions/other-authorities`, function (req, res) {
    // Clear error flags when navigating to the page
    req.session.data['errorthispage'] = "false";
    req.session.data['errortypeone'] = "false";
    req.session.data['errortypetwo'] = "false";
    
    // Capture the query parameter if coming from check answers
    if (req.query.camefromcheckanswers === 'true') {
      req.session.data['camefromcheckanswers'] = 'true';
    }
    
    res.render(`versions/${version}/${section}/other-permissions/other-authorities`);
  });

  // Other authorities router (POST)
  router.post(`/versions/${version}/${section}/other-permissions/other-authorities-router`, function (req, res) {
    // Clear error flags
    req.session.data['errorthispage'] = "false";
    req.session.data['errortypeone'] = "false";
    req.session.data['errortypetwo'] = "false";

    // Get the radio value
    const otherPermissions = req.session.data['low-complexity-other-permissions'];
    const otherPermissionsDetails = req.session.data['low-complexity-other-permissions-details'];

    // If "No" is selected, clear the textarea data
    if (otherPermissions === 'No') {
      delete req.session.data['low-complexity-other-permissions-details'];
    }

    // Validate: check if radio is selected
    if (!otherPermissions) {
      // Set error flags
      req.session.data['errorthispage'] = "true";
      req.session.data['errortypeone'] = "true";
      
      // Redirect back to the same page with errors
      res.redirect('other-authorities');
    } else if (otherPermissions === 'Yes' && (!otherPermissionsDetails || otherPermissionsDetails.trim() === '')) {
      // If Yes is selected, check if textarea has content
      req.session.data['errorthispage'] = "true";
      req.session.data['errortypetwo'] = "true";
      
      // Redirect back to the same page with errors
      res.redirect('other-authorities');
    } else {
      // Validation passed - set completion flag
      req.session.data['low-complexity-other-permissions-completed'] = true;
      
      // Check if we need to return to check answers
      if (req.session.data['camefromcheckanswers'] === 'true') {
        req.session.data['camefromcheckanswers'] = false;
        res.redirect('../check-your-answers#other-permissions');
      } else {
        res.redirect('../marine-licence-start-page');
      }
    }
  });

  // Consultation and advertising page
  router.get(`/versions/${version}/${section}/other-permissions/consultation-and-advertising`, function (req, res) {
    // Clear error flags when navigating to the page
    req.session.data['errorthispage'] = "false";
    req.session.data['errortypeone'] = "false";
    req.session.data['errortypetwo'] = "false";
    
    // Capture the query parameter if coming from check answers
    if (req.query.camefromcheckanswers === 'true') {
      req.session.data['camefromcheckanswers'] = 'true';
    }
    
    res.render(`versions/${version}/${section}/other-permissions/consultation-and-advertising`);
  });

  // Consultation and advertising router (POST)
  router.post(`/versions/${version}/${section}/other-permissions/consultation-and-advertising-router`, function (req, res) {
    // Clear error flags
    req.session.data['errorthispage'] = "false";
    req.session.data['errortypeone'] = "false";
    req.session.data['errortypetwo'] = "false";

    // Get the radio value
    const consultation = req.session.data['low-complexity-consultation'];
    const consultationDetails = req.session.data['low-complexity-consultation-details'];

    // If "No" is selected, clear the textarea data
    if (consultation === 'No') {
      delete req.session.data['low-complexity-consultation-details'];
    }

    // Validate: check if radio is selected
    if (!consultation) {
      // Set error flags
      req.session.data['errorthispage'] = "true";
      req.session.data['errortypeone'] = "true";
      
      // Redirect back to the same page with errors
      res.redirect('consultation-and-advertising');
    } else if (consultation === 'Yes' && (!consultationDetails || consultationDetails.trim() === '')) {
      // If Yes is selected, check if textarea has content
      req.session.data['errorthispage'] = "true";
      req.session.data['errortypetwo'] = "true";
      
      // Redirect back to the same page with errors
      res.redirect('consultation-and-advertising');
    } else {
      // Validation passed - set completion flag
      req.session.data['low-complexity-consultation-completed'] = true;
      
      // Check if we need to return to check answers
      if (req.session.data['camefromcheckanswers'] === 'true') {
        req.session.data['camefromcheckanswers'] = false;
        res.redirect('../check-your-answers#other-permissions');
      } else {
        res.redirect('../marine-licence-start-page');
      }
    }
  });

  ///////////////////////////////////////////
  // Sharing your project information publicly (withholding information
  // from the public register). Mirrors the WFD flow: a No answer ends the
  // task on the first page; a Yes answer goes through a reason page and on
  // to a mini check your answers page, which becomes the entry point.
  ///////////////////////////////////////////

  const SHARING_NATIONAL_SECURITY = 'National security reasons';

  function clearSharingAnswers(data) {
    delete data['low-complexity-sharing-information-reason'];
    delete data['low-complexity-sharing-information-approval'];
    delete data['low-complexity-sharing-information-details'];
    delete data['low-complexity-sharing-information-reason-answered'];
  }

  function clearSharingData(data) {
    clearSharingAnswers(data);
    delete data['low-complexity-sharing-information'];
    delete data['low-complexity-sharing-information-completed'];
    delete data['low-complexity-sharing-information-from-cya'];
    delete data['low-complexity-sharing-information-from-main-cya'];
    delete data['low-complexity-sharing-information-original'];
    delete data['low-complexity-sharing-information-reason-original'];
    delete data['low-complexity-sharing-information-error'];
  }

  function sharingReasonPage(data) {
    return data['low-complexity-sharing-information-reason'] === SHARING_NATIONAL_SECURITY
      ? 'sharing-your-project-information-publicly-national-security'
      : 'sharing-your-project-information-publicly-commercial';
  }

  // The kit copies the session into the template before these routes run, so
  // render from the live session to pick up flags set in the same request.
  // The error is shown once, then cleared so it is gone on the next visit.
  function renderSharing(req, res, page) {
    const data = Object.assign({}, req.session.data);
    delete req.session.data['low-complexity-sharing-information-error'];
    res.render(`versions/${version}/${section}/${page}`, { data: data });
  }

  // Leaving the task with a No answer, or from the mini check your answers page
  function finishSharing(req, res) {
    const data = req.session.data;
    data['low-complexity-sharing-information-completed'] = true;
    data['low-complexity-sharing-information-from-cya'] = false;
    if (data['low-complexity-sharing-information-from-main-cya']) {
      data['low-complexity-sharing-information-from-main-cya'] = false;
      return res.redirect('check-your-answers#sharing-your-project-information-publicly');
    }
    res.redirect('marine-licence-start-page');
  }

  // First question – entry point from the task list
  router.get(`/versions/${version}/${section}/sharing-your-project-information-publicly`, function (req, res) {
    const data = req.session.data;

    // Change link on the main check your answers page (the No answer end-point)
    if (req.query.camefromcheckanswers === 'true') {
      data['low-complexity-sharing-information-from-main-cya'] = true;
    }

    // Change link on the mini check your answers page – snapshot the answers so
    // an unchanged answer can jump straight back
    if (req.query.fromcheckanswers === 'true') {
      data['low-complexity-sharing-information-original'] = data['low-complexity-sharing-information'];
      data['low-complexity-sharing-information-reason-original'] = data['low-complexity-sharing-information-reason'];
      data['low-complexity-sharing-information-from-cya'] = true;
      return renderSharing(req, res, 'sharing-your-project-information-publicly');
    }

    // Re-entry from the task list after a Yes path – go to the mini check page
    if (data['low-complexity-sharing-information-completed'] && data['low-complexity-sharing-information'] === 'Yes' && !data['low-complexity-sharing-information-error']) {
      return res.redirect('sharing-your-project-information-publicly-check-answers');
    }

    renderSharing(req, res, 'sharing-your-project-information-publicly');
  });

  router.post(`/versions/${version}/${section}/sharing-your-project-information-publicly-router`, function (req, res) {
    const data = req.session.data;
    delete data['low-complexity-sharing-information-error'];

    const answer = data['low-complexity-sharing-information'];
    const reason = data['low-complexity-sharing-information-reason'];
    const original = data['low-complexity-sharing-information-original'];
    const originalReason = data['low-complexity-sharing-information-reason-original'];
    delete data['low-complexity-sharing-information-original'];
    delete data['low-complexity-sharing-information-reason-original'];

    if (!answer) {
      data['low-complexity-sharing-information-error'] = 'answer';
      return res.redirect('sharing-your-project-information-publicly');
    }

    if (answer === 'No') {
      clearSharingAnswers(data);
      return finishSharing(req, res);
    }

    if (!reason) {
      data['low-complexity-sharing-information-error'] = 'reason';
      return res.redirect('sharing-your-project-information-publicly');
    }

    // Editing from the mini check page and nothing has changed – jump straight back
    if (data['low-complexity-sharing-information-from-cya'] && answer === original && reason === originalReason) {
      return res.redirect('sharing-your-project-information-publicly-check-answers');
    }

    // A different reason from the one last answered means the earlier answers no
    // longer apply – however the applicant got back here (Change link or Back)
    if (reason !== data['low-complexity-sharing-information-reason-answered']) {
      delete data['low-complexity-sharing-information-approval'];
      delete data['low-complexity-sharing-information-details'];
    }

    res.redirect(sharingReasonPage(data));
  });

  // National security reasons
  router.get(`/versions/${version}/${section}/sharing-your-project-information-publicly-national-security`, function (req, res) {
    if (req.query.fromcheckanswers === 'true') {
      req.session.data['low-complexity-sharing-information-from-cya'] = true;
    }
    renderSharing(req, res, 'sharing-your-project-information-publicly-national-security');
  });

  router.post(`/versions/${version}/${section}/sharing-your-project-information-publicly-national-security-router`, function (req, res) {
    const data = req.session.data;
    delete data['low-complexity-sharing-information-error'];

    const approval = data['low-complexity-sharing-information-approval'];
    const details = data['low-complexity-sharing-information-details'];

    if (!approval) {
      data['low-complexity-sharing-information-error'] = 'approval';
      return res.redirect('sharing-your-project-information-publicly-national-security');
    }

    if (approval === 'No') {
      delete data['low-complexity-sharing-information-details'];
    } else if (!details || details.trim() === '') {
      data['low-complexity-sharing-information-error'] = 'details';
      return res.redirect('sharing-your-project-information-publicly-national-security');
    }

    data['low-complexity-sharing-information-reason-answered'] = data['low-complexity-sharing-information-reason'];
    res.redirect('sharing-your-project-information-publicly-check-answers');
  });

  // Commercial or industrial confidentiality reasons
  router.get(`/versions/${version}/${section}/sharing-your-project-information-publicly-commercial`, function (req, res) {
    if (req.query.fromcheckanswers === 'true') {
      req.session.data['low-complexity-sharing-information-from-cya'] = true;
    }
    renderSharing(req, res, 'sharing-your-project-information-publicly-commercial');
  });

  router.post(`/versions/${version}/${section}/sharing-your-project-information-publicly-commercial-router`, function (req, res) {
    const data = req.session.data;
    delete data['low-complexity-sharing-information-error'];

    const details = data['low-complexity-sharing-information-details'];

    if (!details || details.trim() === '') {
      data['low-complexity-sharing-information-error'] = 'details';
      return res.redirect('sharing-your-project-information-publicly-commercial');
    }

    delete data['low-complexity-sharing-information-approval'];
    data['low-complexity-sharing-information-reason-answered'] = data['low-complexity-sharing-information-reason'];
    res.redirect('sharing-your-project-information-publicly-check-answers');
  });

  // Mini check your answers page
  router.get(`/versions/${version}/${section}/sharing-your-project-information-publicly-check-answers`, function (req, res) {
    // Change link on the main check your answers page (the Yes answer path)
    if (req.query.camefromcheckanswers === 'true') {
      req.session.data['low-complexity-sharing-information-from-main-cya'] = true;
    }
    renderSharing(req, res, 'sharing-your-project-information-publicly-check-answers');
  });

  router.post(`/versions/${version}/${section}/sharing-your-project-information-publicly-check-answers-router`, function (req, res) {
    finishSharing(req, res);
  });

  // Cancel – wipes every answer so the next entry is fresh
  router.get(`/versions/${version}/${section}/sharing-your-project-information-publicly-cancel`, function (req, res) {
    clearSharingData(req.session.data);
    res.redirect('marine-licence-start-page');
  });

  // Check your answers GET route (shell)
  router.get(`/versions/${version}/${section}/check-your-answers`, function (req, res) {
    res.render(`versions/${version}/${section}/check-your-answers`);
  });

  ///////////////////////////////////////////
  // Declaration
  ///////////////////////////////////////////

  // Declaration POST router
  router.post(`/versions/${version}/${section}/declaration-router`, function (req, res) {
    // Mark application as sent
    req.session.data['low-complexity-application-status'] = 'sent';
    req.session.data['low-complexity-application-reference'] = 'MLA/2026/10025';
    
    // Set submission date to current date
    const today = new Date();
    const day = today.getDate();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = months[today.getMonth()];
    const year = today.getFullYear();
    req.session.data['low-complexity-submission-date'] = `${day} ${month} ${year}`;
    
    // Also store sort value for submitted date (YYMMDD format)
    const sortYear = year.toString().slice(-2);
    const sortMonth = (today.getMonth() + 1).toString().padStart(2, '0');
    const sortDay = day.toString().padStart(2, '0');
    req.session.data['low-complexity-submission-date-sort'] = `${sortYear}${sortMonth}${sortDay}`;
    
    res.redirect('confirmation');
  });

  ///////////////////////////////////////////
  // Environmental assessments section
  ///////////////////////////////////////////

  // Environmental assessments index page
  router.get(`/versions/${version}/${section}/environmental-assessments`, function (req, res) {
    res.render(`versions/${version}/${section}/environmental-assessments/index`);
  });

  // ============================================================
  // WFD — helper: clear all WFD session data
  // ============================================================
  function clearWfdData(data) {
    delete data['low-complexity-wfd-within-nautical-mile'];
    delete data['low-complexity-wfd-excluded-activities'];
    delete data['low-complexity-wfd-filename'];
    delete data['low-complexity-wfd-completed'];
    delete data['low-complexity-wfd-from-cya'];
    delete data['low-complexity-wfd-from-main-cya'];
    delete data['low-complexity-wfd-q1-original'];
    delete data['low-complexity-wfd-q2-original'];
    delete data['low-complexity-wfd-q1-error'];
    delete data['low-complexity-wfd-q2-error'];
  }

  // ============================================================
  // WFD entry point — smart-routes on re-entry
  // ============================================================
  router.get(`/versions/${version}/${section}/environmental-assessments/water-framework-directive`, function (req, res) {
    const fromCya = req.query.fromcheckanswers === 'true';

    // Coming via the WFD card Change link on the MAIN check-your-answers page
    // (the "No to 1nm" end-point). Flag it so Continue returns to the main check page.
    if (req.query.camefromcheckanswers === 'true') {
      req.session.data['low-complexity-wfd-from-main-cya'] = true;
    }

    if (fromCya) {
      // Coming via a Change link from the WFD CYA page — snapshot the current answer
      // (so an unchanged answer can jump straight back) and set the from-cya flag so
      // Cancel links are hidden. Downstream answers are preserved and only cleared in
      // the router if the answer actually changes.
      req.session.data['low-complexity-wfd-q1-original'] = req.session.data['low-complexity-wfd-within-nautical-mile'];
      req.session.data['low-complexity-wfd-from-cya'] = true;
      delete req.session.data['low-complexity-wfd-q1-error'];
      return res.render(`versions/${version}/${section}/environmental-assessments/water-framework-directive`);
    }

    // Fresh entry from task list
    delete req.session.data['low-complexity-wfd-q1-error'];

    if (req.session.data['low-complexity-wfd-completed']) {
      // Already completed — skip before-you-start
      if (req.session.data['low-complexity-wfd-within-nautical-mile'] === 'No') {
        // Re-entry after a No answer: show Q1 with answer pre-selected
        return res.render(`versions/${version}/${section}/environmental-assessments/water-framework-directive`);
      }
      // Re-entry after a Yes path: go to CYA
      return res.redirect('water-framework-directive-check-answers');
    }

    // Not yet started — show before-you-start page
    res.redirect('water-framework-directive-before-you-start');
  });

  // ============================================================
  // WFD before you start page
  // ============================================================
  router.get(`/versions/${version}/${section}/environmental-assessments/water-framework-directive-before-you-start`, function (req, res) {
    res.render(`versions/${version}/${section}/environmental-assessments/water-framework-directive-before-you-start`);
  });

  router.post(`/versions/${version}/${section}/environmental-assessments/water-framework-directive-before-you-start-router`, function (req, res) {
    res.redirect('water-framework-directive-q1');
  });

  // ============================================================
  // WFD Q1 — Is your project within one nautical mile of the coast?
  // ============================================================
  router.get(`/versions/${version}/${section}/environmental-assessments/water-framework-directive-q1`, function (req, res) {
    res.render(`versions/${version}/${section}/environmental-assessments/water-framework-directive`);
  });

  router.post(`/versions/${version}/${section}/environmental-assessments/water-framework-directive-router`, function (req, res) {
    delete req.session.data['low-complexity-wfd-q1-error'];

    const answer = req.session.data['low-complexity-wfd-within-nautical-mile'];
    const fromCya = req.session.data['low-complexity-wfd-from-cya'];
    const fromMainCya = req.session.data['low-complexity-wfd-from-main-cya'];
    const original = req.session.data['low-complexity-wfd-q1-original'];

    if (!answer) {
      req.session.data['low-complexity-wfd-q1-error'] = "true";
      return res.redirect('water-framework-directive-q1');
    }

    // Editing from the WFD CYA page and the answer is unchanged — jump straight back
    if (fromCya && original !== undefined && answer === original) {
      delete req.session.data['low-complexity-wfd-q1-original'];
      return res.redirect('water-framework-directive-check-answers');
    }
    delete req.session.data['low-complexity-wfd-q1-original'];

    if (answer === 'No') {
      // Clear all downstream data
      delete req.session.data['low-complexity-wfd-excluded-activities'];
      delete req.session.data['low-complexity-wfd-filename'];
      req.session.data['low-complexity-wfd-completed'] = true;
      req.session.data['low-complexity-wfd-from-cya'] = false;
      // Came from the main check page — return there, anchored on the WFD card
      if (fromMainCya) {
        req.session.data['low-complexity-wfd-from-main-cya'] = false;
        return res.redirect('../check-your-answers#water-framework-directive');
      }
      return res.redirect('../marine-licence-start-page');
    }

    // answer === 'Yes'
    return res.redirect('water-framework-directive-excluded-activities');
  });

  // ============================================================
  // WFD Q2 — Is your project limited to excluded activities?
  // ============================================================
  router.get(`/versions/${version}/${section}/environmental-assessments/water-framework-directive-excluded-activities`, function (req, res) {
    const fromCya = req.query.fromcheckanswers === 'true';

    if (fromCya) {
      // Snapshot the current answer; downstream is only cleared in the router if it changes
      req.session.data['low-complexity-wfd-q2-original'] = req.session.data['low-complexity-wfd-excluded-activities'];
      req.session.data['low-complexity-wfd-from-cya'] = true;
    }

    delete req.session.data['low-complexity-wfd-q2-error'];
    res.render(`versions/${version}/${section}/environmental-assessments/water-framework-directive-excluded-activities`);
  });

  router.post(`/versions/${version}/${section}/environmental-assessments/water-framework-directive-excluded-activities-router`, function (req, res) {
    delete req.session.data['low-complexity-wfd-q2-error'];

    const answer = req.session.data['low-complexity-wfd-excluded-activities'];
    const fromCya = req.session.data['low-complexity-wfd-from-cya'];
    const original = req.session.data['low-complexity-wfd-q2-original'];

    if (!answer) {
      req.session.data['low-complexity-wfd-q2-error'] = "true";
      return res.redirect('water-framework-directive-excluded-activities');
    }

    // Editing from the WFD CYA page and the answer is unchanged — jump straight back
    if (fromCya && original !== undefined && answer === original) {
      delete req.session.data['low-complexity-wfd-q2-original'];
      return res.redirect('water-framework-directive-check-answers');
    }
    delete req.session.data['low-complexity-wfd-q2-original'];

    if (answer === 'Yes') {
      // Excluded activity — clear downstream data and go to CYA
      delete req.session.data['low-complexity-wfd-filename'];
      return res.redirect('water-framework-directive-check-answers');
    }

    // answer === 'No'
    return res.redirect('water-framework-directive-upload');
  });

  // ============================================================
  // WFD file upload page
  // ============================================================
  router.get(`/versions/${version}/${section}/environmental-assessments/water-framework-directive-upload`, function (req, res) {
    const fromCya = req.query.fromcheckanswers === 'true';

    if (fromCya) {
      req.session.data['low-complexity-wfd-from-cya'] = true;
    }

    res.render(`versions/${version}/${section}/environmental-assessments/water-framework-directive-upload`);
  });

  router.post(`/versions/${version}/${section}/environmental-assessments/water-framework-directive-upload-router`, function (req, res) {
    // Prototype: pretend a file was uploaded. In reject journey v2 this replaces
    // the water sample document with a proper assessment.
    req.session.data['low-complexity-wfd-filename'] = req.session.data['reject-version'] === 'v2' && req.session.data['resubmit-draft-created']
      ? 'water-framework-directive-assessment.odt'
      : 'WFD.doc';
    return res.redirect('water-framework-directive-check-answers');
  });

  // ============================================================
  // Redact — session writes go to a file store asynchronously, so a
  // redirect can otherwise be followed before the write lands and the
  // next page renders stale answers. Flush first, then redirect.
  // ============================================================
  function redirectOnceSaved (req, res, target) {
    req.session.save(function () {
      res.redirect(target);
    });
  }

  // ============================================================
  // Redact — the documents a case officer can swap for a copy the
  // applicant has resent with their own redactions applied. Keeping the
  // wording, the card to return to and the replacement filename in one
  // place means the templates only ever pass the key around.
  // ============================================================
  const REPLACEABLE_DOCUMENTS = {
    drawing: {
      label: 'Site 1 - Construction drawing 1',
      anchor: 'construction-drawing-1',
      filename: 'site1-drawing1-redacted.pdf',
      hint: 'The file must be a PDF or image (.bmp, .gif, .jpg, .jpeg, .png, .tif) and no larger than 10MB.'
    },
    wfd: {
      label: 'Water Framework Directive assessment',
      anchor: 'wfd-assessment',
      filename: 'wfd-assessment-redacted.doc',
      hint: 'You can only upload a file that is a .docx, .odt or .pdf.'
    },
    // Marine plan policy supporting documents. Same file types as the
    // applicant's upload page. Labelled by filename, as "Upload a replacement
    // Supporting document 2 document" doubles up.
    'supporting-1': {
      label: 'teignmouth-pontoon-ecological-assessment.pdf',
      anchor: 'supporting-document-1',
      filename: 'teignmouth-pontoon-ecological-assessment-redacted.pdf',
      hint: 'The file must be a .pdf, .doc, .docx or .odt and no larger than 10MB.'
    },
    'supporting-2': {
      label: 'teignmouth-pontoon-technical-specification.pdf',
      anchor: 'supporting-document-2',
      filename: 'teignmouth-pontoon-technical-specification-redacted.pdf',
      hint: 'The file must be a .pdf, .doc, .docx or .odt and no larger than 10MB.'
    },
    'supporting-3': {
      label: 'teignmouth-pontoon-operations-plan.pdf',
      anchor: 'supporting-document-3',
      filename: 'teignmouth-pontoon-operations-plan-redacted.pdf',
      hint: 'The file must be a .pdf, .doc, .docx or .odt and no larger than 10MB.'
    }
  };

  // ============================================================
  // Redact — case officer uploads a replacement for a document the
  // applicant has resent with their own redactions applied
  // ============================================================
  router.post(`/versions/${version}/${section}/redact/replace-document-router`, function (req, res) {
    const document = REPLACEABLE_DOCUMENTS[req.session.data['redact-replacing']];

    if (!document) {
      return redirectOnceSaved(req, res, 'redact-details');
    }

    // Prototype: pretend the redacted copy was uploaded, and drop the case
    // officer back at the card they were working on.
    req.session.data[`redact-${req.session.data['redact-replacing']}-filename`] = document.filename;

    return redirectOnceSaved(req, res, `redact-details#${document.anchor}`);
  });

  // ============================================================
  // Redact — the redaction page posts here on save, preview, or on the
  // way to replacing a document. The kit's autoStoreData has already
  // written every answer to the session by the time this runs; all this
  // does is decide where to send the case officer next.
  //
  // `_next` starts with an underscore so the kit deliberately does not
  // store it — it stays a one-off instruction, not session state.
  // ============================================================
  router.post(`/versions/${version}/${section}/redact/redact-router`, function (req, res) {
    // Previewing shows work in progress, so it must not claim the
    // application has been redacted.
    if (req.body._next === 'preview') {
      return redirectOnceSaved(req, res, 'preview');
    }

    if (req.body._next === 'replace-document') {
      // Tell the upload page which document it is asking for, and where to
      // send the case officer back to.
      const document = REPLACEABLE_DOCUMENTS[req.body['redact-replacing']];

      if (document) {
        req.session.data['redact-replacing-label'] = document.label;
        req.session.data['redact-replacing-anchor'] = document.anchor;
        req.session.data['redact-replacing-hint'] = document.hint;
      }

      return redirectOnceSaved(req, res, 'replace-document');
    }

    req.session.data['redact-saved'] = 'yes';
    return redirectOnceSaved(req, res, 'redact-details');
  });

  // ============================================================
  // WFD cancel — wipes every WFD session key so next entry is fresh
  // ============================================================
  router.get(`/versions/${version}/${section}/environmental-assessments/wfd-cancel`, function (req, res) {
    clearWfdData(req.session.data);
    res.redirect('../marine-licence-start-page');
  });

  // ============================================================
  // WFD check your answers page
  // ============================================================
  router.get(`/versions/${version}/${section}/environmental-assessments/water-framework-directive-check-answers`, function (req, res) {
    // Reached via the WFD card Change link on the MAIN check-your-answers page
    // (the "Yes to 1nm" path). Flag it so Continue returns to the main check page.
    if (req.query.camefromcheckanswers === 'true') {
      req.session.data['low-complexity-wfd-from-main-cya'] = true;
    }
    res.render(`versions/${version}/${section}/environmental-assessments/water-framework-directive-check-answers`);
  });

  router.post(`/versions/${version}/${section}/environmental-assessments/water-framework-directive-check-answers-router`, function (req, res) {
    req.session.data['low-complexity-wfd-completed'] = true;
    req.session.data['low-complexity-wfd-from-cya'] = false;
    // Came from the main check page — return there, anchored on the WFD card
    if (req.session.data['low-complexity-wfd-from-main-cya']) {
      req.session.data['low-complexity-wfd-from-main-cya'] = false;
      return res.redirect('../check-your-answers#water-framework-directive');
    }
    res.redirect('../marine-licence-start-page');
  });

  ///////////////////////////////////////////
  // Sign-in and Organisation Selector
  ///////////////////////////////////////////

  // Sign-in GET route
  router.get(`/versions/${version}/${section}/sign-in`, function (req, res) {
    // Clear all low-complexity session data for a fresh start
    // We delete individual properties rather than replacing the entire session object
    // to ensure session persistence works correctly
    
    // Clear project and journey data
    delete req.session.data['low-complexity-project-name-text-input'];
    delete req.session.data['low-complexity-project-background'];
    delete req.session.data['low-complexity-project-background-completed'];
    delete req.session.data['start-date-month'];
    delete req.session.data['start-date-year'];
    delete req.session.data['end-date-month'];
    delete req.session.data['end-date-year'];
    delete req.session.data['low-complexity-dates-completed'];
    
    // Clear site details data
    delete req.session.data['has-visited-site-details'];
    delete req.session.data['low-complexity-site-name-completed'];
    delete req.session.data['low-complexity-construction-files'];
    delete req.session.data['construction-delete-next'];
    delete req.session.data['low-complexity-type-of-activity'];
    delete req.session.data['low-complexity-type-of-works'];
    delete req.session.data['low-complexity-type-of-works-previous'];
    delete req.session.data['low-complexity-construction-structures'];
    delete req.session.data['low-complexity-type-of-activity-completed'];
    delete req.session.data['low-complexity-activity-description-completed'];
    delete req.session.data['low-complexity-site-duration-completed'];
    delete req.session.data['low-complexity-schedule-completed'];
    delete req.session.data['low-complexity-impacts-completed'];
    
    // Clear environmental assessments data
    delete req.session.data['low-complexity-wfd-within-nautical-mile'];
    delete req.session.data['low-complexity-wfd-excluded-activities'];
    delete req.session.data['low-complexity-wfd-filename'];
    delete req.session.data['low-complexity-wfd-completed'];
    delete req.session.data['low-complexity-wfd-from-cya'];
    delete req.session.data['low-complexity-wfd-from-main-cya'];
    delete req.session.data['low-complexity-wfd-q1-original'];
    delete req.session.data['low-complexity-wfd-q2-original'];
    delete req.session.data['low-complexity-wfd-q1-error'];
    delete req.session.data['low-complexity-wfd-q2-error'];
    
    // Clear other permissions data
    delete req.session.data['low-complexity-special-legal-powers'];
    delete req.session.data['low-complexity-special-legal-powers-details'];
    delete req.session.data['low-complexity-special-legal-powers-completed'];
    delete req.session.data['low-complexity-harbour-authority'];
    delete req.session.data['low-complexity-harbour-authority-details'];
    delete req.session.data['low-complexity-harbour-authority-completed'];
    delete req.session.data['low-complexity-other-permissions'];
    delete req.session.data['low-complexity-other-permissions-details'];
    delete req.session.data['low-complexity-other-permissions-completed'];
    delete req.session.data['low-complexity-consultation'];
    delete req.session.data['low-complexity-consultation-details'];
    delete req.session.data['low-complexity-consultation-completed'];
    
    // Clear sharing information data
    clearSharingData(req.session.data);

    // Clear reject / resubmit journey data so the resubmit draft does not linger
    delete req.session.data['resubmit-draft-created'];
    delete req.session.data['resubmit-draft-created-date'];
    delete req.session.data['deleted-plymouth-resubmit'];
    delete req.session.data['reject-version'];

    // Clear error flags
    delete req.session.data['errorthispage'];
    delete req.session.data['errortypeone'];
    delete req.session.data['errortypetwo'];
    
    // Clear organisation data when user signs in
    delete req.session.data['organisation-name'];
    delete req.session.data['changing-organisation'];
    delete req.session.data['organisation-selector-return-to'];
    delete req.session.data['goto-after-org-selector'];
    
    // Store user_type if provided (for organisation vs individual)
    if (req.query.user_type === 'organisation') {
      req.session.data['user_type'] = 'organisation';
    } else {
      // Individual user: clear user_type and set display name for the name bar
      delete req.session.data['user_type'];
      req.session.data['organisation-name'] = 'Sam Evans';
    }
    
    // Store goto parameter if provided (for returning to homepage after sign-out)
    if (req.query.goto) {
      req.session.data['goto'] = req.query.goto;
    }
    
    res.render(`versions/${version}/${section}/sign-in`);
  });

  // Sign-in POST router
  router.post(`/versions/${version}/${section}/sign-in-router`, function (req, res) {
    // Check if there's a goto parameter
    const gotoPage = req.session.data['goto'];
    
    // if a user is an org user then redirect to select an org
    if (req.session.data['user_type'] === 'organisation') {
      // Clear the flag to ensure this is treated as a new selection
      delete req.session.data['changing-organisation'];
      // Store goto for later use
      if (gotoPage) {
        req.session.data['goto-after-org-selector'] = gotoPage;
      }
      res.redirect('organisation-selector');
    } else {
      // For individual users, redirect based on goto parameter or default to project name start
      if (gotoPage === 'homepage') {
        delete req.session.data['goto'];
        res.redirect('homepage');
      } else {
        res.redirect('application-name-start');
      }
    }
  });

  // Organisation selector GET route
  router.get(`/versions/${version}/${section}/organisation-selector`, function (req, res) {
    // Check if user is changing organisation (from homepage switcher)
    const isChangingOrg = req.query.change === 'true';
    if (isChangingOrg) {
      req.session.data['changing-organisation'] = 'true';
    }
    
    // Store returnTo parameter if provided
    if (req.query.returnTo) {
      req.session.data['organisation-selector-return-to'] = req.query.returnTo;
    }

    // Get list of organisations (using the same data structure as exemptions)
    const allOrganisations = [
      { value: "Sam Evans", text: "Sam Evans" },
      { value: "Brighton Marina Operations Ltd", text: "Brighton Marina Operations Ltd" },
      { value: "Exmouth Oysters Ltd", text: "Exmouth Oysters Ltd" },
      { value: "Grimsby Fish Dock Enterprise Ltd", text: "Grimsby Fish Dock Enterprise Ltd" },
      { value: "North East Wind Farms Ltd", text: "North East Wind Farms Ltd" },
      { value: "Ramsgate Marina Ltd", text: "Ramsgate Marina Ltd" }
    ];

    // Filter out current organisation if user is changing
    const currentOrganisation = req.session.data['organisation-name'];
    const organisations = allOrganisations.filter(org => org.value !== currentOrganisation);

    res.render(`versions/${version}/${section}/organisation-selector`, {
      organisations: organisations,
      changingOrganisation: isChangingOrg
    });
  });

  // Organisation selector POST router
  router.post(`/versions/${version}/${section}/organisation-selector-router`, function (req, res) {
    // Turn off errors by default
    req.session.data['errorthispage'] = "false";
    req.session.data['errortypeone'] = "false";

    // Check if the radio button is selected
    if (req.session.data['organisation-name'] === undefined) {
      req.session.data['errorthispage'] = "true";
      req.session.data['errortypeone'] = "true";
      res.redirect('organisation-selector');
    } else {
      // If the user is changing their organisation, redirect to the return destination
      if (req.session.data['changing-organisation'] === 'true') {
        // Reset the flag
        delete req.session.data['changing-organisation'];
        
        // Check if there's a stored return destination
        const returnTo = req.session.data['organisation-selector-return-to'];
        if (returnTo) {
          delete req.session.data['organisation-selector-return-to'];
          res.redirect(returnTo);
        } else {
          // Default to homepage
          res.redirect('homepage');
        }
      } else {
        // Check if there's a stored goto destination
        const gotoPage = req.session.data['goto-after-org-selector'];
        if (gotoPage === 'homepage') {
          delete req.session.data['goto-after-org-selector'];
          delete req.session.data['goto'];
          res.redirect('homepage');
        } else {
          // Default to application-name-start for new users
          delete req.session.data['goto-after-org-selector'];
          res.redirect('application-name-start');
        }
      }
    }
  });

  ///////////////////////////////////////////
  // Homepage
  ///////////////////////////////////////////

  // Homepage GET route
  router.get(`/versions/${version}/${section}/homepage`, function (req, res) {
    res.render(`versions/${version}/${section}/homepage`);
  });

  ///////////////////////////////////////////
  // Projects page
  ///////////////////////////////////////////

  // Projects GET route
  router.get(`/versions/${version}/${section}/submissions`, function (req, res) {
    res.render(`versions/${version}/${section}/submissions`);
  });

  // Projects withdraw GET route (for demo)
  router.get(`/versions/${version}/${section}/projects-withdraw`, function (req, res) {
    res.render(`versions/${version}/${section}/projects-withdraw`);
  });

  ///////////////////////////////////////////
  // Delete functionality
  ///////////////////////////////////////////

  // Delete GET route
  router.get(`/versions/${version}/${section}/delete`, function (req, res) {
    // Store the project identifier from query parameter
    if (req.query.project) {
      req.session.data['project'] = req.query.project;
    }
    // Store the project type from query parameter
    if (req.query.type) {
      req.session.data['project-type'] = req.query.type;
    }
    // Store the project name from query parameter
    if (req.query.name) {
      req.session.data['project-name'] = req.query.name;
    }
    // Store the return page from query parameter
    if (req.query.return) {
      req.session.data['return-page'] = req.query.return;
    }
    
    // Render with local variables to ensure data is available immediately
    res.render(`versions/${version}/${section}/delete`, {
      projectFromQuery: req.query.project,
      projectTypeFromQuery: req.query.type,
      projectNameFromQuery: req.query.name,
      returnPageFromQuery: req.query.return
    });
  });

  // Delete POST router
  router.post(`/versions/${version}/${section}/delete-router`, function (req, res) {
    // Get the project identifier
    const projectToDelete = req.query.project || req.session.data['project'];
    
    // Set a flag to hide the deleted project (dynamic based on project identifier)
    if (projectToDelete) {
      req.session.data[`deleted-${projectToDelete}`] = 'true';
    }
    
    // Get the return page
    const returnPage = req.session.data['return-page'] || 'submissions';
    
    // Clear the project data
    delete req.session.data['project'];
    delete req.session.data['project-type'];
    delete req.session.data['project-name'];
    delete req.session.data['return-page'];
    
    // Redirect back to the appropriate submissions page
    res.redirect(returnPage);
  });

  ///////////////////////////////////////////
  // Withdraw functionality
  ///////////////////////////////////////////

  // Withdraw GET route
  router.get(`/versions/${version}/${section}/withdraw`, function (req, res) {
    // Store the project identifier from query parameter
    if (req.query.project) {
      req.session.data['project'] = req.query.project;
    }
    // Store the project type from query parameter
    if (req.query.type) {
      req.session.data['project-type'] = req.query.type;
    }
    // Store the project name from query parameter
    if (req.query.name) {
      req.session.data['project-name'] = req.query.name;
    }
    // Store the return page from query parameter
    if (req.query.return) {
      req.session.data['return-page'] = req.query.return;
    }
    
    // Render with local variables to ensure data is available immediately
    res.render(`versions/${version}/${section}/withdraw`, {
      projectFromQuery: req.query.project,
      projectTypeFromQuery: req.query.type,
      projectNameFromQuery: req.query.name,
      returnPageFromQuery: req.query.return
    });
  });

  // Withdraw POST router
  router.post(`/versions/${version}/${section}/withdraw-router`, function (req, res) {
    // Get the project identifier
    const projectToWithdraw = req.query.project || req.session.data['project'];
    
    // Set a flag to mark the project as withdrawn (dynamic based on project identifier)
    if (projectToWithdraw) {
      req.session.data[`withdrawn-${projectToWithdraw}`] = 'true';
    }
    
    // Get the return page
    const returnPage = req.session.data['return-page'] || 'submissions';
    
    // Clear the project data
    delete req.session.data['project'];
    delete req.session.data['project-type'];
    delete req.session.data['project-name'];
    delete req.session.data['return-page'];
    
    // Redirect back to the appropriate submissions page
    res.redirect(returnPage);
  });

  // Pontoon landing page – pass showBackToProjects explicitly (query is not
  // available in auto-rendered views; only session data is)
  router.get(`/versions/${version}/${section}/email-landings/pontoon-landing`, function (req, res) {
    const showBackToProjects = req.query.from === 'submissions';

    if (!showBackToProjects) {
      delete req.session.data.from;
    }

    res.render(`versions/${version}/${section}/email-landings/pontoon-landing`, {
      showBackToProjects: showBackToProjects
    });
  });

  // Plymouth Sound landing page – pass showBackToProjects explicitly (query is not
  // available in auto-rendered views; only session data is)
  router.get(`/versions/${version}/${section}/email-landings/plymouth-sound-landing`, function (req, res) {
    const showBackToProjects = req.query.from === 'submissions';

    if (!showBackToProjects) {
      delete req.session.data.from;
    }

    res.render(`versions/${version}/${section}/email-landings/plymouth-sound-landing`, {
      showBackToProjects: showBackToProjects
    });
  });

  ///////////////////////////////////////////
  // Reject / resubmit journey
  ///////////////////////////////////////////

  // Clears every key the resubmit seed sets, returning the session to its
  // pre-Continue state. This is what guarantees no resubmit draft can show on
  // the Submissions page (neither the dedicated row nor the generic
  // application-name row) until Continue is clicked again.
  function clearResubmitDraft(d) {
    const keys = [
      'low-complexity-application-status', 'low-complexity-application-reference',
      'resubmit-draft-created', 'resubmit-draft-created-date', 'deleted-plymouth-resubmit',
      'low-complexity-project-name-text-input',
      'low-complexity-project-background', 'low-complexity-project-background-completed',
      'start-date-month', 'start-date-year', 'end-date-month', 'end-date-year', 'low-complexity-dates-completed',
      'low-complexity-site-location-method', 'has-visited-site-details',
      'low-complexity-site-name', 'low-complexity-site-name-completed',
      'low-complexity-file-upload-activities', 'low-complexity-construction-files',
      'construction-delete-next', 'site-details-confirmed-complete',
      'mpp-previously-unlocked',
      'low-complexity-wfd-within-nautical-mile', 'low-complexity-wfd-completed',
      'low-complexity-wfd-excluded-activities', 'low-complexity-wfd-filename',
      'low-complexity-special-legal-powers', 'low-complexity-special-legal-powers-completed',
      'low-complexity-harbour-authority', 'low-complexity-harbour-authority-details', 'low-complexity-harbour-authority-completed',
      'low-complexity-other-permissions', 'low-complexity-other-permissions-details', 'low-complexity-other-permissions-completed',
      'low-complexity-consultation', 'low-complexity-consultation-details', 'low-complexity-consultation-completed',
      'low-complexity-fee-estimate-completed', 'low-complexity-fee-terms-checkbox', 'low-complexity-fee-acceptance',
      'invoice-address-type', 'invoice-address-line-1', 'invoice-address-line-2', 'invoice-town-city',
      'invoice-county', 'invoice-postcode', 'invoice-full-name', 'invoice-organisation-name',
      'invoice-phone', 'invoice-email', 'invoice-po-required', 'low-complexity-invoicing-completed',
      'low-complexity-sharing-information', 'low-complexity-sharing-information-completed',
      'low-complexity-sharing-information-reason', 'low-complexity-sharing-information-approval',
      'low-complexity-sharing-information-details', 'low-complexity-sharing-information-reason-answered'
    ];
    keys.forEach(function (k) { delete d[k]; });
    ['s-acc-1', 's-bio-1', 's-agg-4', 's-emp-1', 's-uwn-2'].forEach(function (key) {
      delete d['marine-plan-policy-' + key + '-completed'];
      delete d['marine-plan-policy-v2-' + key + '-completed'];
    });
  }

  // Update and resubmit page — reset any previously-created resubmit draft so it
  // only (re)appears once Continue is clicked. Being on this page means the user
  // is about to create the draft; until they submit, no draft should exist.
  // no-store prevents the browser serving a cached page on back-navigation.
  router.get(`/versions/${version}/${section}/update-and-resubmit`, function (req, res) {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    clearResubmitDraft(req.session.data);
    res.render(`versions/${version}/${section}/update-and-resubmit`);
  });

  // Seeds a brand new draft that mirrors the original (rejected) Plymouth Sound
  // cable laying application, so the marine licence start page shows a fully
  // completed draft that can be reviewed, corrected and resubmitted.
  router.get(`/versions/${version}/${section}/seed-resubmit-draft`, function (req, res) {
    seedResubmitDraft(req.session.data);
    res.redirect('marine-licence-start-page');
  });

  // Shared by the v1 and v2 reject journeys: copies the original Plymouth Sound
  // answers into a new draft application.
  function seedResubmitDraft(d) {

    // Treat as a fresh draft application
    d['low-complexity-application-status'] = 'draft';
    d['low-complexity-application-reference'] = '-';

    // Mark that the resubmit draft has been created. This is what makes the new
    // draft show on the Projects page and switches the "unable to progress"
    // landing page and the original application's view-details page to their
    // post-resubmit state. Store the creation date in GOV.UK format.
    d['resubmit-draft-created'] = 'true';
    // Re-running Continue after a delete should bring the draft back
    delete d['deleted-plymouth-resubmit'];
    const now = new Date();
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'];
    d['resubmit-draft-created-date'] = `${now.getDate()} ${monthNames[now.getMonth()]} ${now.getFullYear()}`;

    // --- Project details ---
    d['low-complexity-project-name-text-input'] = 'Plymouth Sound cable laying';
    d['low-complexity-project-background'] = "Southwest Marine Works Ltd will install a subsea telecommunications cable across Plymouth Sound to connect a new coastal monitoring station on Mount Batten to the mainland network. The works involve laying approximately 2.4 kilometres of fibre optic cable along a pre-surveyed route on the seabed, with sections buried using a jetting sled to protect the cable from vessel anchors and fishing activity. Landfall points will be established at Mount Batten Pier and Queen Anne's Battery, with cable protection installed at both shore ends.";
    d['low-complexity-project-background-completed'] = true;

    d['start-date-month'] = '6';
    d['start-date-year'] = '2026';
    d['end-date-month'] = '1';
    d['end-date-year'] = '2027';
    d['low-complexity-dates-completed'] = true;

    // --- Site and activity details (file upload path, single site + activity) ---
    d['low-complexity-site-location-method'] = 'file-upload';
    d['has-visited-site-details'] = true;
    d['low-complexity-site-name'] = "Plymouth Sound cable route – Mount Batten to Queen Anne's Battery";
    d['low-complexity-site-name-completed'] = true;
    d['low-complexity-file-upload-activities'] = [
      {
        activityNumber: 1,
        'low-complexity-type-of-activity': 'construction',
        'low-complexity-type-of-activity-completed': true,
        'low-complexity-type-of-works': 'construction-new',
        'low-complexity-construction-structures': ['subsea-cables'],
        'low-complexity-activity-description': "Installation of a single 48-core armoured fibre optic telecommunications cable (nominal outer diameter 32mm) along a pre-surveyed route of approximately 2.4 kilometres across Plymouth Sound. The cable will be surface-laid from a cable lay barge and buried to a target depth of 0.6 to 1.0 metres using a water-jetting sled. Where burial to target depth is not achievable due to rock or hard substrate, the cable will be protected using concrete mattresses and rock bags. At each landfall (Mount Batten Pier and Queen Anne's Battery) the cable will be brought ashore through pre-installed ducts and protected with cast-iron split-pipe and a short section of rock armour.",
        'low-complexity-activity-description-completed': true,
        'low-complexity-site-duration-years': '0',
        'low-complexity-site-duration-months': '1',
        'low-complexity-site-duration-completed': true,
        'low-complexity-date-completed-by': 'No',
        'low-complexity-date-completed-by-completed': true,
        'low-complexity-months-of-activity': 'Yes',
        'low-complexity-months-of-activity-details': 'Installation to be carried out between June and September to make use of the calmer summer weather window and to avoid the peak overwintering period for waterfowl in the Sound.',
        'low-complexity-months-of-activity-completed': true,
        'low-complexity-working-hours': 'Marine operations on a 24-hour basis over a continuous installation window of up to 5 days. Landfall works at each shore end limited to Monday to Saturday, 07:00 to 19:00.',
        'low-complexity-working-hours-completed': true
      }
    ];
    // Construction of new works activity — seed a completed construction drawing upload
    d['low-complexity-construction-files'] = [
      { fileNumber: 1, filename: 'tech-drawing.pdf' }
    ];
    d['site-details-confirmed-complete'] = true;

    // --- Marine plan policy considerations (5 active policies in this prototype) ---
    // The start page reads either the v1 (marine-plan-policy-) or v2
    // (marine-plan-policy-v2-) flags depending on the session's mpp-version, so
    // seed both variants to keep the section Completed whichever is active.
    // Use the latest (v2) Marine plan policies task list (Cross-cutting, etc.).
    d['mpp-version'] = '2';
    d['mpp-previously-unlocked'] = true;
    ['s-acc-1', 's-bio-1', 's-agg-4', 's-emp-1', 's-uwn-2'].forEach(function (key) {
      d['marine-plan-policy-' + key + '-completed'] = true;
      d['marine-plan-policy-v2-' + key + '-completed'] = true;
    });

    // Carry over the original (incorrect) S-BIO-1 answer of "Not applicable" so
    // the applicant can review and correct it before resubmitting.
    d['marine-plan-policy-s-bio-1-text'] = 'Not applicable';
    d['marine-plan-policy-v2-s-bio-1-text'] = 'Not applicable';

    // --- Water Framework Directive ---
    // Carries over the original (incorrect) answer of "No" so the applicant can
    // review and correct it before resubmitting.
    d['low-complexity-wfd-within-nautical-mile'] = 'No';
    d['low-complexity-wfd-completed'] = true;

    // --- Other permissions ---
    d['low-complexity-special-legal-powers'] = 'No';
    d['low-complexity-special-legal-powers-completed'] = true;
    d['low-complexity-harbour-authority'] = 'Yes';
    d['low-complexity-harbour-authority-details'] = "Dockyard Port of Plymouth. The works have been discussed with the Queen's Harbour Master (QHM Plymouth), who controls the Dockyard Port, and with Cattewater Harbour Commissioners. A works licence and dive/vessel operation approvals will be obtained from QHM before marine operations begin. QHM ref: QHM/PLY/2026/117.";
    d['low-complexity-harbour-authority-completed'] = true;
    d['low-complexity-other-permissions'] = 'Yes';
    d['low-complexity-other-permissions-details'] = "Plymouth City Council — pre-application advice sought regarding the landfall works. Devon and Severn IFCA — consulted in relation to fishing activity along the route. Natural England — pre-application advice sought in relation to the Plymouth Sound and Estuaries SAC and MCZ.";
    d['low-complexity-other-permissions-completed'] = true;
    d['low-complexity-consultation'] = 'Yes';
    d['low-complexity-consultation-details'] = "Consulted the Queen's Harbour Master, Cattewater Harbour Commissioners, Devon and Severn IFCA, Natural England and local sailing and diving clubs. No objections raised subject to adequate burial and protection and avoidance of designated features.";
    d['low-complexity-consultation-completed'] = true;

    // --- Fee estimate ---
    d['low-complexity-fee-estimate-completed'] = 'true';
    d['low-complexity-fee-terms-checkbox'] = 'agree';
    d['low-complexity-fee-acceptance'] = 'yes';
    delete d['low-complexity-fee-estimate-rejected'];

    // --- Invoicing details ---
    d['invoice-address-type'] = 'uk';
    d['invoice-address-line-1'] = "Unit 7, Queen Anne's Battery";
    d['invoice-address-line-2'] = 'Coxside';
    d['invoice-town-city'] = 'Plymouth';
    d['invoice-county'] = 'Devon';
    d['invoice-postcode'] = 'PL4 0LP';
    d['invoice-full-name'] = 'Rachel Stow';
    d['invoice-organisation-name'] = 'Southwest Marine Works Ltd';
    d['invoice-phone'] = '01752 900123';
    d['invoice-email'] = 'accounts@southwestmarineworks.co.uk';
    d['invoice-po-required'] = 'no';
    d['low-complexity-invoicing-completed'] = true;

    // --- Sharing project information publicly ---
    d['low-complexity-sharing-information'] = 'No';
    d['low-complexity-sharing-information-completed'] = true;
  }

  // v1 inbox and email – opening either switches the Submissions row and view
  // details to the v1 'Unable to progress' version. Every other journey shows
  // the application as 'Rejected'.
  router.get(`/versions/${version}/${section}/emails/inbox-reject`, function (req, res) {
    req.session.data['reject-version'] = 'v1';
    res.render(`versions/${version}/${section}/emails/inbox-reject`);
  });

  router.get(`/versions/${version}/${section}/emails/unable-to-progress`, function (req, res) {
    req.session.data['reject-version'] = 'v1';
    res.render(`versions/${version}/${section}/emails/unable-to-progress`);
  });

  ///////////////////////////////////////////
  // Reject journey v2
  ///////////////////////////////////////////

  // Copies the rejected application into a new draft, with the two sections
  // the case officer flagged.
  function createRejectV2Draft(d) {
    clearResubmitDraft(d);
    seedResubmitDraft(d);
    d['reject-version'] = 'v2';

    // Site 1 – Activity 2
    d['low-complexity-file-upload-activities'].push({
      activityNumber: 2,
      'low-complexity-type-of-activity': 'removal',
      'low-complexity-type-of-activity-completed': true,
      'low-complexity-removal-type': 'one-off-first-time',
      'low-complexity-removal-substances-objects': ['piles-piled-structures'],
      'low-complexity-activity-description': 'The existing timber mooring piles at Mount Batten Pier, up to 4 in total, will be removed to clear the cable landfall. Each pile will be extracted using a vibro-hammer mounted on a crane barge, working around low tide. The removed piles will be lifted onto the barge and taken ashore for disposal at a licensed waste facility.',
      'low-complexity-activity-description-completed': true,
      'low-complexity-site-duration-years': '0',
      'low-complexity-site-duration-months': '1',
      'low-complexity-site-duration-completed': true,
      'low-complexity-date-completed-by': 'No',
      'low-complexity-date-completed-by-completed': true,
      'low-complexity-months-of-activity': 'No',
      'low-complexity-months-of-activity-completed': true,
      'low-complexity-working-hours': 'Monday to Saturday, 07:00 to 19:00, working around low tide at Mount Batten Pier.',
      'low-complexity-working-hours-completed': true
    });

    // Water Framework Directive – the seeded answer of 'No' to being within one
    // nautical mile (so no assessment was uploaded) is what the case officer flagged

    // Marine plan policies – the live policies were answered properly, but
    // S-AGG-4 was answered 'Not applicable', which the case officer flagged.
    // The text matches the original application's view details page.
    const mppText = {
      's-agg-4': 'Not applicable',
      's-bio-1': 'A benthic survey of the cable route has been carried out. The route is predominantly mobile sand and gravel that is regularly disturbed by tidal action and vessel activity. Small areas of more sensitive habitat identified during the survey have been avoided through micro-routeing. Disturbance from jetting is temporary and the seabed is expected to recover naturally within a short period.',
      's-uwn-2': 'No significant underwater noise impact is anticipated. Plymouth Sound is already exposed to regular commercial, naval and recreational vessel noise and the temporary works do not materially add to background levels.',
      's-acc-1': 'Public access to the foreshore at the landfall points will be maintained wherever safe to do so. Short-term localised restrictions may be required during landfall works for public safety, and these will be clearly signed and kept to the minimum duration necessary. The buried cable does not restrict access once installed.',
      's-emp-1': 'The installation will be led by a specialist marine cable contractor. Where practicable, local vessel crews and support staff will work alongside the specialist team, helping to build cable installation experience in the Plymouth marine sector.'
    };
    Object.keys(mppText).forEach(function (key) {
      d['marine-plan-policy-' + key + '-text'] = mppText[key];
      d['marine-plan-policy-v2-' + key + '-text'] = mppText[key];
    });

    // New application, so the fee estimate has to be done again
    delete d['low-complexity-fee-estimate-completed'];
    delete d['low-complexity-fee-terms-checkbox'];
    delete d['low-complexity-fee-acceptance'];
  }

  // Opening the email or inbox does not reset anything (session data is cleared
  // by hand before each demo), so signing back in shows the rejected page as
  // the applicant left it.
  function startRejectV2(req) {
    req.session.data['reject-version'] = 'v2';
  }

  router.get(`/versions/${version}/${section}/emails/inbox-rejected`, function (req, res) {
    startRejectV2(req);
    res.render(`versions/${version}/${section}/emails/inbox-rejected`);
  });

  router.get(`/versions/${version}/${section}/emails/rejected`, function (req, res) {
    startRejectV2(req);
    res.render(`versions/${version}/${section}/emails/rejected`);
  });

  function rejectV2DraftExists(d) {
    return d['resubmit-draft-created'] && !d['deleted-plymouth-resubmit'];
  }

  // 'Your application has been rejected' page. Always shown for the rejected
  // application, whether the applicant arrives from the email or Submissions.
  // Once a new application has been created from it, the 'Create new
  // application' button is replaced by inset text pointing to Submissions.
  router.get(`/versions/${version}/${section}/application-rejected`, function (req, res) {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    req.session.data['reject-version'] = 'v2';
    res.render(`versions/${version}/${section}/application-rejected`, {
      showBackToSubmissions: req.query.from === 'submissions',
      draftExists: rejectV2DraftExists(req.session.data)
    });
  });

  // 'Create new application' – copies the rejected application into a new
  // draft and goes straight to the task list (no interstitial page).
  router.get(`/versions/${version}/${section}/create-new-application`, function (req, res) {
    createRejectV2Draft(req.session.data);
    res.redirect('marine-licence-start-page');
  });


  ///////////////////////////////////////////
  // Transfer to MCMS journeys
  ///////////////////////////////////////////

  // Opening an inbox or email sets which transfer journey the Lyme Regis
  // pontoon application is in, which switches its Submissions row and view
  // details status:
  //   v1        – Transferred
  //   v2-moving – Moving to MCMS (step 1: case officer has requested the transfer)
  //   v2-ready  – Closed (step 2: draft has been recreated in MCMS)
  //   v3-moving, v3-ready – same statuses as v2, with the v3 pages
  [
    ['inbox-transfer', 'v1'], ['transfer', 'v1'],
    ['inbox-transfer-moving', 'v2-moving'], ['transfer-moving', 'v2-moving'],
    ['inbox-transfer-ready', 'v2-ready'], ['transfer-ready', 'v2-ready'],
    ['inbox-transfer-moving-v3', 'v3-moving'], ['transfer-moving-v3', 'v3-moving'],
    ['inbox-transfer-ready-v3', 'v3-ready'], ['transfer-ready-v3', 'v3-ready']
  ].forEach(function ([page, transferVersion]) {
    router.get(`/versions/${version}/${section}/emails/${page}`, function (req, res) {
      req.session.data['transfer-version'] = transferVersion;
      res.render(`versions/${version}/${section}/emails/${page}`);
    });
  });

  ['application-moving-to-mcms', 'application-ready-in-mcms',
   'application-moving-to-mcms-v3', 'application-ready-in-mcms-v3'].forEach(function (page) {
    router.get(`/versions/${version}/${section}/${page}`, function (req, res) {
      res.render(`versions/${version}/${section}/${page}`, {
        showBackToSubmissions: req.query.from === 'submissions'
      });
    });
  });


  ///////////////////////////////////////////
  // Withhold information notification journey
  ///////////////////////////////////////////

  // Arriving from the Notify email resets the demo so the task starts unread,
  // and puts the application back to the assessment stage, where the
  // notification is the only task and there is no site notice yet.
  router.get(`/versions/${version}/${section}/emails/withhold-information`, function (req, res) {
    req.session.data['dawlish-stage'] = 'withhold';
    delete req.session.data['withhold-information-read'];
    delete req.session.data['withhold-information-reason'];
    delete req.session.data['withdrawn-dawlish'];
    resetSiteNotice(req);
    res.render(`versions/${version}/${section}/emails/withhold-information`);
  });

  // ?reason=national | commercial | both - which reasons the case officer picked
  // in MAS. Query is not available to auto-rendered views, so pass it as a render
  // local as well as storing it for when the applicant comes back to the page.
  router.get(`/versions/${version}/${section}/withhold-information/notification`, function (req, res) {
    if (req.query.reason) {
      req.session.data['withhold-information-reason'] = req.query.reason;
    }

    // The earlier withholding and site notice user testing journeys (?ut=2 and
    // ?ut=3) only show the commercial confidentiality decision, unless a
    // ?reason= link has picked something else.
    const defaultReason = ['2', '3'].includes(req.session.data['ut']) ? 'commercial' : 'both';

    res.render(`versions/${version}/${section}/withhold-information/notification`, {
      reason: req.session.data['withhold-information-reason'] || defaultReason
    });
  });

  router.post(`/versions/${version}/${section}/withhold-information/notification-router`, function (req, res) {
    req.session.data['withhold-information-read'] = true;
    res.redirect('../view-details/dawlish-harbour-pontoon');
  });

  ///////////////////////////////////////////
  // Site notice journey
  ///////////////////////////////////////////

  {
    // Evidence is held as an array of location objects on the session so the
    // "add another location" loop can grow and shrink. One empty location is
    // seeded so the applicant always has a first card to fill in.
    //
    //   { name, day, month, year, closeup, position }
    //
    // Every question page saves and returns to the task page, anchored to the
    // card it belongs to, the same way Review site details works.
    const SITE_NOTICE_STEPS = ['name', 'day', 'month', 'year', 'closeup', 'position'];

    const SITE_NOTICE_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'];

    function siteNoticeLocations(req) {
      let locations = req.session.data['site-notice-locations'];
      if (!Array.isArray(locations) || locations.length === 0) {
        locations = [{}];
        req.session.data['site-notice-locations'] = locations;
      }
      return locations;
    }

    // Index is 1-based in the URL because it is also the number shown on screen.
    function siteNoticeIndex(req) {
      const locations = siteNoticeLocations(req);
      const number = parseInt(req.query.location, 10) || 1;
      return Math.min(Math.max(number, 1), locations.length);
    }

    // "15 3 2026" reads like a form field rather than an answer, so the task
    // list shows the month by name. Anything that is not a month number is left
    // as typed rather than guessed at.
    function siteNoticeDate(location) {
      if (!location.day) {
        return null;
      }
      const month = SITE_NOTICE_MONTHS[parseInt(location.month, 10) - 1] || location.month;
      return `${location.day} ${month} ${location.year}`;
    }

    function siteNoticeLocationComplete(location) {
      return SITE_NOTICE_STEPS.every(function (key) {
        return Boolean(location && location[key]);
      });
    }

    function siteNoticeComplete(req) {
      return siteNoticeLocations(req).every(siteNoticeLocationComplete);
    }

    // Form fields are cleared off the session after saving so the next location
    // does not open with the previous one's answers already in the boxes.
    function siteNoticeClearFields(req) {
      const fields = ['location-name', 'displayed-date-day', 'displayed-date-month',
        'displayed-date-year', 'close-up-filename', 'position-filename'];
      fields.forEach(function (field) {
        delete req.session.data[field];
      });
    }

    // Saving anything takes the applicant back to the task page, at the card
    // they were working on.
    function siteNoticeSaved(req, res, number) {
      siteNoticeClearFields(req);
      res.redirect(`display#location-${number}`);
    }

    // Validation is emptiness only, as on the other prototype question pages.
    // The flag lives just long enough to survive the redirect back.
    function siteNoticeInvalid(req, res, page, number) {
      req.session.data[`site-notice-error-${page}`] = 'true';
      res.redirect(`${page}?location=${number}`);
    }

    function renderSiteNoticeQuestion(req, res, page) {
      const number = siteNoticeIndex(req);
      const errorKey = `site-notice-error-${page}`;
      const showError = req.session.data[errorKey] === 'true';

      // Read once and clear, so returning to a page later is not still in error.
      delete req.session.data[errorKey];

      res.render(`versions/${version}/${section}/site-notice/${page}`, {
        locationNumber: number,
        location: siteNoticeLocations(req)[number - 1] || {},
        showError: showError
      });
    }

    // Arriving from the Notify email resets the demo and moves the application
    // to the consultation stage, where the site notice is the outstanding task.
    router.get(`/versions/${version}/${section}/emails/site-notice`, function (req, res) {
      resetSiteNotice(req);
      delete req.session.data['withdrawn-dawlish'];
      req.session.data['dawlish-stage'] = 'site-notice';

      // By the time the consultation period opens the withholding information
      // notification has been dealt with, so it shows as a read record above
      // the site notice rather than as another outstanding task.
      req.session.data['withhold-information-read'] = true;

      // ?sites=multiple demos an application covering more than one site.
      if (req.query.sites === 'multiple') {
        req.session.data['site-notice-multiple-sites'] = 'yes';
      }

      res.render(`versions/${version}/${section}/emails/site-notice`, {
        sites: req.query.sites
      });
    });

    // The inbox leaves the demo alone (opening the email resets it) and only
    // passes ?sites=multiple on to the email link.
    router.get(`/versions/${version}/${section}/emails/inbox-site-notice`, function (req, res) {
      res.render(`versions/${version}/${section}/emails/inbox-site-notice`, {
        sites: req.query.sites
      });
    });

    router.get(`/versions/${version}/${section}/site-notice/display`, function (req, res) {
      const locations = siteNoticeLocations(req);

      res.render(`versions/${version}/${section}/site-notice/display`, {
        locations: locations.map(function (location, position) {
          return {
            number: position + 1,
            name: location.name,
            date: siteNoticeDate(location),
            closeup: location.closeup,
            position: location.position,
            // Location 1 is part of the task itself, so only the locations the
            // applicant added can be deleted again.
            canDelete: position > 0
          };
        }),
        allComplete: siteNoticeComplete(req),
        // Only set when the resubmit demo seeds an earlier sent date.
        sentDate: req.session.data['site-notice-sent-date']
      });
    });

    // Add another location - adds an empty card to the task page for the
    // applicant to start filling in, rather than opening the first question.
    router.get(`/versions/${version}/${section}/site-notice/add-location`, function (req, res) {
      const locations = siteNoticeLocations(req);
      locations.push({});
      siteNoticeClearFields(req);
      res.redirect(`display#location-${locations.length}`);
    });

    router.get(`/versions/${version}/${section}/site-notice/location-name`, function (req, res) {
      renderSiteNoticeQuestion(req, res, 'location-name');
    });

    router.post(`/versions/${version}/${section}/site-notice/location-name-router`, function (req, res) {
      const number = siteNoticeIndex(req);
      const name = (req.body['location-name'] || '').trim();

      if (!name) {
        return siteNoticeInvalid(req, res, 'location-name', number);
      }

      siteNoticeLocations(req)[number - 1].name = name;
      siteNoticeSaved(req, res, number);
    });

    router.get(`/versions/${version}/${section}/site-notice/date-displayed`, function (req, res) {
      renderSiteNoticeQuestion(req, res, 'date-displayed');
    });

    router.post(`/versions/${version}/${section}/site-notice/date-displayed-router`, function (req, res) {
      const number = siteNoticeIndex(req);
      const day = (req.body['displayed-date-day'] || '').trim();
      const month = (req.body['displayed-date-month'] || '').trim();
      const year = (req.body['displayed-date-year'] || '').trim();

      if (!day || !month || !year) {
        return siteNoticeInvalid(req, res, 'date-displayed', number);
      }

      const location = siteNoticeLocations(req)[number - 1];
      location.day = day;
      location.month = month;
      location.year = year;
      siteNoticeSaved(req, res, number);
    });

    router.get(`/versions/${version}/${section}/site-notice/close-up-photo`, function (req, res) {
      renderSiteNoticeQuestion(req, res, 'close-up-photo');
    });

    // The form is not multipart, so the page copies the chosen file name into a
    // hidden field. The uploads are not validated, so the fallback name keeps
    // the loop moving when someone continues without picking anything.
    router.post(`/versions/${version}/${section}/site-notice/close-up-photo-router`, function (req, res) {
      const number = siteNoticeIndex(req);
      siteNoticeLocations(req)[number - 1].closeup =
        (req.body['close-up-filename'] || '').trim() || 'close-up-of-notice.jpg';
      siteNoticeSaved(req, res, number);
    });

    router.get(`/versions/${version}/${section}/site-notice/position-photo`, function (req, res) {
      renderSiteNoticeQuestion(req, res, 'position-photo');
    });

    router.post(`/versions/${version}/${section}/site-notice/position-photo-router`, function (req, res) {
      const number = siteNoticeIndex(req);
      siteNoticeLocations(req)[number - 1].position =
        (req.body['position-filename'] || '').trim() || 'notice-in-position.jpg';
      siteNoticeSaved(req, res, number);
    });

    router.get(`/versions/${version}/${section}/site-notice/delete-location`, function (req, res) {
      const number = siteNoticeIndex(req);
      res.render(`versions/${version}/${section}/site-notice/delete-location`, {
        locationNumber: number,
        location: siteNoticeLocations(req)[number - 1] || {}
      });
    });

    // Locations renumber themselves after a delete, so location 3 becomes
    // location 2 and the captions follow.
    router.post(`/versions/${version}/${section}/site-notice/delete-location-router`, function (req, res) {
      const locations = siteNoticeLocations(req);
      const number = parseInt(req.body['location-number'], 10) || 1;

      if (locations.length > 1) {
        locations.splice(number - 1, 1);
      } else {
        locations[0] = {};
      }

      siteNoticeClearFields(req);
      res.redirect('display');
    });

    // The button is only rendered once every location is complete, so this is
    // just a backstop against a direct post.
    router.post(`/versions/${version}/${section}/site-notice/send-proof-router`, function (req, res) {
      if (!siteNoticeComplete(req)) {
        return res.redirect('display');
      }

      req.session.data['site-notice-sent'] = true;
      res.redirect('../view-details/dawlish-harbour-pontoon');
    });

    ///////////////////////////////////////////
    // Resubmit site notice evidence journey
    ///////////////////////////////////////////

    // A separate task that follows Display a site notice. The case officer has
    // rejected the photographs for one or more locations, and only those
    // locations come back to the applicant. Each keeps the number it had in the
    // original task, so "Location 1 evidence" means the same thing on both.
    //
    //   { number, reason, closeup, position }
    //
    // The name and date were accepted, so they are read from the original
    // evidence rather than copied. The original evidence is left alone as the
    // record of what was first sent.
    const SITE_NOTICE_REJECTION_REASON = 'The close-up photo is blurred, so we cannot read the text on the notice or the date you wrote on it. Take the photo again in good light, holding your camera steady and close enough that all the text is in focus.';

    // A date some days back, split the way the date question stores it.
    function siteNoticeDateParts(daysAgo) {
      const date = new Date();
      date.setDate(date.getDate() - daysAgo);
      return {
        day: String(date.getDate()),
        month: String(date.getMonth() + 1),
        year: String(date.getFullYear())
      };
    }

    // Puts the application where the demo needs it: withholding read, the
    // site notice evidence sent for one location, and that location's
    // photographs rejected.
    //
    // Dates are relative so they never go stale. The notice went up 8 days
    // ago and the evidence was sent 6 days ago, so Display a site notice shows
    // an earlier date than the resubmission. Only this demo sets the sent
    // date; the first site notice journey still shows today.
    function siteNoticeResubmitSeed(req) {
      req.session.data['dawlish-stage'] = 'site-notice-resubmit';
      req.session.data['withhold-information-read'] = true;
      req.session.data['site-notice-locations'] = [Object.assign({
        name: 'Dawlish notice board',
        closeup: 'Dawlish-notice-close-up.jpg',
        position: 'Dawlish-notice-surroundings.jpg'
      }, siteNoticeDateParts(8))];
      req.session.data['site-notice-sent'] = true;
      req.session.data['site-notice-sent-date'] = siteNoticeDate(siteNoticeDateParts(6));
      req.session.data['site-notice-resubmit-locations'] = [{
        number: 1,
        reason: SITE_NOTICE_REJECTION_REASON
      }];
      delete req.session.data['site-notice-resubmit-sent'];
    }

    // Landing on the task page cold, without the email, still gets a
    // rejected location to work with.
    function siteNoticeResubmitLocations(req) {
      if (!Array.isArray(req.session.data['site-notice-resubmit-locations'])) {
        siteNoticeResubmitSeed(req);
      }
      return req.session.data['site-notice-resubmit-locations'];
    }

    function siteNoticeResubmitLocation(req) {
      const locations = siteNoticeResubmitLocations(req);
      const number = parseInt(req.query.location, 10);
      return locations.find(function (location) {
        return location.number === number;
      }) || locations[0];
    }

    // Both photos have to come in again, even if only one was rejected.
    function siteNoticeResubmitComplete(req) {
      return siteNoticeResubmitLocations(req).every(function (location) {
        return Boolean(location.closeup && location.position);
      });
    }

    // The upload pages are the same ones Display a site notice uses. Only
    // where the form posts to changes.
    function renderSiteNoticeResubmitUpload(req, res, page) {
      const location = siteNoticeResubmitLocation(req);
      res.render(`versions/${version}/${section}/site-notice/${page}`, {
        locationNumber: location.number,
        location: location,
        formAction: `resubmit-${page}-router`,
        showError: false
      });
    }

    function siteNoticeResubmitSaved(req, res, number) {
      siteNoticeClearFields(req);
      res.redirect(`resubmit#location-${number}`);
    }

    // Arriving from the Notify email resets the demo and moves the
    // application to the resubmit stage.
    router.get(`/versions/${version}/${section}/emails/site-notice-resubmit`, function (req, res) {
      resetSiteNotice(req);
      delete req.session.data['withdrawn-dawlish'];
      siteNoticeResubmitSeed(req);
      res.render(`versions/${version}/${section}/emails/site-notice-resubmit`);
    });

    router.get(`/versions/${version}/${section}/site-notice/resubmit`, function (req, res) {
      const resubmitLocations = siteNoticeResubmitLocations(req);
      const originals = siteNoticeLocations(req);

      res.render(`versions/${version}/${section}/site-notice/resubmit`, {
        locations: resubmitLocations.map(function (location) {
          const original = originals[location.number - 1] || {};
          return {
            number: location.number,
            name: original.name,
            date: siteNoticeDate(original),
            reason: location.reason,
            closeup: location.closeup,
            position: location.position
          };
        }),
        allComplete: siteNoticeResubmitComplete(req),
        sent: Boolean(req.session.data['site-notice-resubmit-sent'])
      });
    });

    router.get(`/versions/${version}/${section}/site-notice/resubmit-close-up-photo`, function (req, res) {
      renderSiteNoticeResubmitUpload(req, res, 'close-up-photo');
    });

    router.post(`/versions/${version}/${section}/site-notice/resubmit-close-up-photo-router`, function (req, res) {
      const location = siteNoticeResubmitLocation(req);
      location.closeup = (req.body['close-up-filename'] || '').trim() || 'Dawlish-close-up.jpg';
      siteNoticeResubmitSaved(req, res, location.number);
    });

    router.get(`/versions/${version}/${section}/site-notice/resubmit-position-photo`, function (req, res) {
      renderSiteNoticeResubmitUpload(req, res, 'position-photo');
    });

    router.post(`/versions/${version}/${section}/site-notice/resubmit-position-photo-router`, function (req, res) {
      const location = siteNoticeResubmitLocation(req);
      location.position = (req.body['position-filename'] || '').trim() || 'Dawlish-surroundings.jpg';
      siteNoticeResubmitSaved(req, res, location.number);
    });

    // As with Send evidence on the first task, the button only shows once
    // every photo is in, so this is a backstop.
    router.post(`/versions/${version}/${section}/site-notice/resubmit-send-router`, function (req, res) {
      if (!siteNoticeResubmitComplete(req)) {
        return res.redirect('resubmit');
      }

      req.session.data['site-notice-resubmit-sent'] = true;
      res.redirect('../view-details/dawlish-harbour-pontoon');
    });

    ///////////////////////////////////////////
    // Consultation summary journey
    ///////////////////////////////////////////

    // Once consultation has closed the case officer writes a summary of the
    // advice and public comments for the applicant in MAS. Marking that task
    // complete sends it. The applicant can read it and, if they want to,
    // comment on it before the deadline. Afterwards the page is a read-only
    // record of the summary and their response.
    //
    // The summary comes from MAS as plain text, so it is held here as
    // paragraphs with no other formatting.
    //
    // The first 4 consultees are consulted on every LCML case. Natural
    // England and the Royal Yachting Association are 2 of the consultees
    // brought in when the case needs them: here, birds that spend the winter
    // nearby and recreational boating in the harbour.
    const CONSULTATION_SUMMARY_CONSULTEES = [
      'Environment Agency',
      'MMO coastal office, Plymouth',
      'Maritime and Coastguard Agency',
      'Devon and Severn Inshore Fisheries and Conservation Authority',
      'Natural England',
      'Royal Yachting Association',
      'Members of the public, through the public register and your site notice'
    ];

    const CONSULTATION_SUMMARY_TEXT = [
      'We asked 6 organisations for advice about your application. We also published it on the public register and you displayed a site notice at the harbour, so members of the public could comment. This summary explains what we were told and what we will do about it.',
      'The Environment Agency did not object. They checked whether the pontoon could affect water quality in the harbour and found it would not. They asked that no paint, cleaning products or wash water from looking after the pontoon gets into the harbour. We will make this a condition of your licence.',
      'Our coastal office in Plymouth told us that small fishing boats use the harbour and land their catch at the fishing quay. The pontoon will not block access to the quay. They suggested you agree the installation dates with the Harbour Master before work starts, so the work does not get in the way of boats using the harbour. We will make this a condition of your licence.',
      'The Maritime and Coastguard Agency did not object. They asked that the pontoon is lit at night and clearly marked, so that other boats can see it. We will make this a condition of your licence.',
      'Devon and Severn Inshore Fisheries and Conservation Authority had no concerns. There are no fishing restrictions or shellfish beds where the pontoon will go.',
      'Natural England told us the pontoon is unlikely to affect Dawlish Warren Special Area of Conservation or the Exe Estuary Special Protection Area. This is because it is small, it floats, and the harbour basin is already busy with boats. They advised that installation work should not take place between October and March, when birds that spend the winter here use the area. Your plan to work between April and September already avoids this. We will make it a condition of your licence.',
      'The Royal Yachting Association supported your application, as it gives paddleboarders and kayakers a safer place to launch than the shared slipway. They asked that people launching from the pontoon keep clear of the harbour entrance. We suggest you include this in the safety briefing you give your customers. We will not make it a condition of your licence.',
      'We received 7 comments from members of the public. 5 raised concerns and 2 supported your application.',
      '3 people, including residents of the flats that overlook the harbour, were worried about noise while the pontoon is being installed. Installation will take about 6 weeks, mostly on weekdays between 8am and 5pm. We think this is reasonable. We will limit any Saturday work to between 8am and 1pm.',
      '2 people were worried that your customers would make it harder to park near the harbour. Parking on land is a matter for Teignbridge District Council, so we cannot take it into account when we decide on your application.',
      '2 people, including a member of the local sailing club, were worried that the pontoon, or people launching from it, could block access to the slipway. Our coastal office and the Royal Yachting Association both told us the pontoon is far enough from the slipway not to get in the way. We do not plan to do anything more about this.',
      '2 people supported your application because it gives paddleboarders and kayakers a safer place to launch, away from boats using the slipway.',
      'We will take any comments you send us into account when we make our decision on your application.'
    ];

    const CONSULTATION_SUMMARY_EXAMPLE_COMMENTS = 'We are happy to agree the installation dates with the Harbour Master and to limit Saturday work to the morning. On lighting, we would like to use solar-powered lights so that we do not need to run a cable along the harbour wall. Can you confirm this would meet the condition?';

    // A date some days back, in the same format as the other Dawlish dates.
    function consultationSummaryDate(daysFromToday) {
      return siteNoticeDate(siteNoticeDateParts(-daysFromToday));
    }

    // Puts the application where the demo needs it: the site notice evidence
    // sent well before, and the summary sent some days
    // ago (0 is today). Every Notify email and index state link starts here.
    // info is the information only version, with nothing to respond to.
    function consultationSummarySeed(req, sentDaysAgo, info) {
      resetSiteNotice(req);
      delete req.session.data['withdrawn-dawlish'];
      req.session.data['dawlish-stage'] = 'consultation-summary';
      // The applicant agreed to share everything publicly, so there was no
      // withholding information notification on this application.
      delete req.session.data['withhold-information-read'];
      req.session.data['site-notice-locations'] = [Object.assign({
        name: 'Dawlish notice board',
        closeup: 'Dawlish-notice-close-up.jpg',
        position: 'Dawlish-notice-surroundings.jpg'
      }, siteNoticeDateParts(sentDaysAgo + 40))];
      req.session.data['site-notice-sent'] = true;
      req.session.data['site-notice-sent-date'] = siteNoticeDate(siteNoticeDateParts(sentDaysAgo + 38));
      req.session.data['consultation-summary-sent-days-ago'] = sentDaysAgo;
      delete req.session.data['consultation-summary-responded'];
      delete req.session.data['consultation-summary-response-date'];
      delete req.session.data['consultation-summary-comment'];
      delete req.session.data['consultation-summary-comments'];
      delete req.session.data['consultation-summary-read'];
      delete req.session.data['consultation-summary-read-date'];
      if (info) {
        req.session.data['consultation-summary-info'] = true;
      } else {
        delete req.session.data['consultation-summary-info'];
      }
    }

    function renderConsultationSummary(req, res, errors) {
      const sentDaysAgo = parseInt(req.session.data['consultation-summary-sent-days-ago'], 10) || 0;
      const responded = Boolean(req.session.data['consultation-summary-responded']);
      const info = Boolean(req.session.data['consultation-summary-info']);

      res.render(`versions/${version}/${section}/consultation-summary/summary`, {
        consultees: CONSULTATION_SUMMARY_CONSULTEES,
        // The last paragraph asks for comments, so the information only
        // version leaves it out
        summary: info ? CONSULTATION_SUMMARY_TEXT.slice(0, -1) : CONSULTATION_SUMMARY_TEXT,
        info: info,
        read: Boolean(req.session.data['consultation-summary-read']),
        readDate: req.session.data['consultation-summary-read-date'],
        sentDate: consultationSummaryDate(-sentDaysAgo),
        deadline: consultationSummaryDate(CONSULTATION_SUMMARY_DAYS_TO_COMMENT - sentDaysAgo),
        responded: responded,
        comment: req.session.data['consultation-summary-comment'],
        comments: req.session.data['consultation-summary-comments'],
        responseDate: req.session.data['consultation-summary-response-date'],
        deadlinePassed: !responded && sentDaysAgo > CONSULTATION_SUMMARY_DAYS_TO_COMMENT,
        errors: errors || {}
      });
    }

    // Arriving from the Notify email resets the demo. The summary was sent
    // today, so the deadline is a week away.
    router.get(`/versions/${version}/${section}/emails/consultation-summary`, function (req, res) {
      consultationSummarySeed(req, 0);
      res.render(`versions/${version}/${section}/emails/consultation-summary`, {
        deadline: consultationSummaryDate(CONSULTATION_SUMMARY_DAYS_TO_COMMENT)
      });
    });

    // The information only version of the email: nothing to respond to.
    router.get(`/versions/${version}/${section}/emails/consultation-summary-info`, function (req, res) {
      consultationSummarySeed(req, 0, true);
      res.render(`versions/${version}/${section}/emails/consultation-summary`, { info: true });
    });

    // ?response=to-do | commented | no-comments | deadline-passed puts the
    // demo in that state and opens the application page, so the index links
    // show the task and application statuses before going into the task.
    router.get(`/versions/${version}/${section}/consultation-summary/state`, function (req, res) {
      const response = req.query.response;
      if (response === 'deadline-passed') {
        consultationSummarySeed(req, CONSULTATION_SUMMARY_DAYS_TO_COMMENT + 3);
      } else if (['to-do', 'commented', 'no-comments'].includes(response)) {
        consultationSummarySeed(req, response === 'to-do' ? 0 : 2);
      }

      if (response === 'commented' || response === 'no-comments') {
        req.session.data['consultation-summary-comment'] = response === 'commented' ? 'yes' : 'no';
        if (response === 'commented') {
          req.session.data['consultation-summary-comments'] = CONSULTATION_SUMMARY_EXAMPLE_COMMENTS;
        }
        req.session.data['consultation-summary-responded'] = true;
        req.session.data['consultation-summary-response-date'] = consultationSummaryDate(0);
      }

      res.redirect('../view-details/dawlish-harbour-pontoon');
    });

    router.get(`/versions/${version}/${section}/consultation-summary/summary`, function (req, res) {
      renderConsultationSummary(req, res);
    });

    // Mark as read and continue, in the information only version
    router.post(`/versions/${version}/${section}/consultation-summary/read-router`, function (req, res) {
      if (!req.session.data['consultation-summary-read']) {
        req.session.data['consultation-summary-read'] = true;
        req.session.data['consultation-summary-read-date'] = consultationSummaryDate(0);
      }
      res.redirect('../view-details/dawlish-harbour-pontoon');
    });

    router.post(`/versions/${version}/${section}/consultation-summary/summary-router`, function (req, res) {
      // The page has no form once they have responded or the deadline has
      // passed, so this is a backstop against a direct post.
      const sentDaysAgo = parseInt(req.session.data['consultation-summary-sent-days-ago'], 10) || 0;
      if (req.session.data['consultation-summary-responded'] || sentDaysAgo > CONSULTATION_SUMMARY_DAYS_TO_COMMENT) {
        return res.redirect('summary');
      }

      const comment = req.session.data['consultation-summary-comment'];
      const comments = (req.session.data['consultation-summary-comments'] || '').trim();
      const errors = {};

      if (comment !== 'yes' && comment !== 'no') {
        errors.comment = 'Select yes if you have any comments on the consultation summary';
      } else if (comment === 'yes' && !comments) {
        errors.comments = 'Enter your comments';
      } else if (comment === 'yes' && comments.length > 2000) {
        errors.comments = 'Your comments must be 2,000 characters or less';
      }

      if (Object.keys(errors).length) {
        return renderConsultationSummary(req, res, errors);
      }

      if (comment === 'no') {
        delete req.session.data['consultation-summary-comments'];
      }
      req.session.data['consultation-summary-responded'] = true;
      req.session.data['consultation-summary-response-date'] = consultationSummaryDate(0);
      res.redirect('../view-details/dawlish-harbour-pontoon');
    });
  }

}
