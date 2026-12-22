
module.exports = function (router) {
// Self-serve v1 site locations routes
const version = "self-serve";
const section = "v1";
const subsection = "site-details";

  // Activity data keys for file upload path
  const ACTIVITY_DATA_KEYS = [
    'low-complexity-type-of-activity',
    'low-complexity-type-of-activity-completed',
    'low-complexity-type-of-activity-previous',
    'low-complexity-type-of-works',
    'low-complexity-type-of-works-previous',
    'low-complexity-deposit-type',
    'low-complexity-deposit-type-previous',
    'low-complexity-removal-type',
    'low-complexity-removal-type-previous',
    'low-complexity-construction-structures',
    'low-complexity-construction-structures-other-details',
    'low-complexity-deposit-substances-objects',
    'low-complexity-deposit-substances-objects-other-details',
    'low-complexity-removal-substances-objects',
    'low-complexity-removal-substances-objects-other-details',
    'low-complexity-activity-description',
    'low-complexity-activity-description-completed',
    'low-complexity-site-duration-years',
    'low-complexity-site-duration-months',
    'low-complexity-site-duration-completed',
    'low-complexity-date-completed-by',
    'low-complexity-date-completed-by-details',
    'low-complexity-date-completed-by-completed',
    'low-complexity-months-of-activity',
    'low-complexity-months-of-activity-details',
    'low-complexity-months-of-activity-completed',
    'low-complexity-working-hours',
    'low-complexity-working-hours-completed',
    'low-complexity-impacts',
    'low-complexity-impacts-completed'
  ];


  // File-upload sites: shared IAT activity, independent site details.
  const siteKeys = [
    'low-complexity-site-name', 'low-complexity-site-name-completed',
    'low-complexity-file-type', 'hasUploadedSiteFile',
    'low-complexity-site-location-change-count',
    'low-complexity-file-upload-activities', 'self-serve-specific-activities', ...ACTIVITY_DATA_KEYS
  ];
  const siteBase = `/versions/${version}/${section}/${subsection}`;
  function sitesFor(session) {
    const d = session.data;
    if (!d['self-serve-sites']) {
      d['self-serve-sites'] = [{ number: 1, values: {} }];
      d['self-serve-active-site'] = 1;
    }
    return d['self-serve-sites'];
  }
  function saveSite(session) {
    const d = session.data;
    const sites = sitesFor(session);
    const site = sites.find(s => s.number === d['self-serve-active-site']);
    if (!site) return;
    site.values = {};
    siteKeys.forEach(k => {
      if (d[k] !== undefined) site.values[k] = JSON.parse(JSON.stringify(d[k]));
    });
  }
  function selectSite(session, site) {
    const d = session.data;
    siteKeys.forEach(k => delete d[k]);
    delete d['low-complexity-current-edit-activity'];
    delete d['low-complexity-site-location-changing'];
    Object.assign(d, JSON.parse(JSON.stringify(site.values)));
    d['self-serve-active-site'] = site.number;
  }
  function siteComplete(site, allowed) {
    const v = site.values;
    const a = (v['low-complexity-file-upload-activities'] || [])[0] || {};
    const selected = v['self-serve-specific-activities'];
    return Boolean(Array.isArray(selected) && selected.length && selected.every(x => allowed.includes(x)) && v.hasUploadedSiteFile && v['low-complexity-site-name-completed'] &&
      v['low-complexity-site-name'] && a['low-complexity-activity-description-completed'] &&
      a['low-complexity-activity-description']);
  }
  function reviewComplete(session) {
    const a = session.data['self-serve-iat-activity'];
    const sites = sitesFor(session);
    return Boolean(a && a.type && a.category && sites.length && sites.every(site => siteComplete(site, a.specificActivities || [])));
  }
  router.get(`${siteBase}/add-another-site`, function(req, res) {
    saveSite(req.session);
    const sites = sitesFor(req.session);
    const site = { number: Math.max(...sites.map(s => s.number)) + 1, values: {} };
    sites.push(site);
    selectSite(req.session, site);
    delete req.session.data['site-details-confirmed-complete'];
    res.redirect(`${siteBase}/which-type-of-file`);
  });
  router.get(`${siteBase}/edit-site`, function(req, res) {
    saveSite(req.session);
    const site = sitesFor(req.session).find(s => s.number === Number(req.query.site));
    const pages = ['site-name', 'change-site-location', 'load-activity', 'which-type-of-file'];
    if (!site || !pages.includes(req.query.page)) return res.redirect(`${siteBase}/review-site-details`);
    selectSite(req.session, site);
    delete req.session.data['site-details-confirmed-complete'];
    const suffix = req.query.page === 'load-activity' ? '?activity=1&page=activity-description' : '';
    res.redirect(`${siteBase}/${req.query.page}${suffix}`);
  });
  // Select specific activities independently for each file-upload site.
  function renderSpecificActivities(req, res, site, selected, error) {
    const allowed = req.session.data['self-serve-iat-activity']?.specificActivities || [];
    res.render(`versions/${version}/${section}/${subsection}/specific-activities`, {
      siteNumber: site.number,
      siteName: site.values['low-complexity-site-name'],
      activityItems: allowed.map(value => ({ value, text: value, checked: selected.includes(value) })),
      selectionError: error
    });
  }

  router.get(`${siteBase}/specific-activities`, function(req, res) {
    saveSite(req.session);
    const site = sitesFor(req.session).find(s => s.number === Number(req.query.site));
    if (!site) return res.redirect(`${siteBase}/review-site-details`);
    renderSpecificActivities(req, res, site, site.values['self-serve-specific-activities'] || [], false);
  });

  router.post(`${siteBase}/specific-activities-router`, function(req, res) {
    const d = req.session.data;
    const site = sitesFor(req.session).find(s => s.number === Number(req.body['site-number']));
    if (!site) return res.redirect(`${siteBase}/review-site-details`);
    const allowed = d['self-serve-iat-activity']?.specificActivities || [];
    const raw = req.body['site-specific-activities'];

const submitted = (Array.isArray(raw) ? raw : raw ? [raw] : [])
  .filter(value => value && value !== '_unchecked');

const selected = allowed.filter(value => submitted.includes(value));

if (!selected.length || submitted.some(value => !allowed.includes(value))) {
  return renderSpecificActivities(req, res, site, selected, true);
}
    saveSite(req.session);
    site.values['self-serve-specific-activities'] = selected;
    if (d['self-serve-active-site'] === site.number) {
      d['self-serve-specific-activities'] = selected;
    }
    delete d['site-details-confirmed-complete'];
    res.redirect(`${siteBase}/review-site-details#site-${site.number}-activity-1`);
  });

  // ==============================================================================================
  // File upload multi-activity helpers
  // ==============================================================================================

  function getFileUploadActivities(session) {
    if (!session.data['low-complexity-file-upload-activities']) {
      // Migrate existing flat session data into activity 1
      const activity = { activityNumber: 1 };
      ACTIVITY_DATA_KEYS.forEach(key => {
        if (session.data[key] !== undefined) {
          activity[key] = session.data[key];
        }
      });
      session.data['low-complexity-file-upload-activities'] = [activity];
    }
    return session.data['low-complexity-file-upload-activities'];
  }

  function getFileUploadActivity(session, activityNumber) {
    const activities = getFileUploadActivities(session);
    return activities.find(a => a.activityNumber === parseInt(activityNumber));
  }

  function loadFileUploadActivityToSession(session, activityNumber) {
    const activity = getFileUploadActivity(session, activityNumber);
    if (!activity) return;
    // Clear all activity keys from session
    ACTIVITY_DATA_KEYS.forEach(key => {
      delete session.data[key];
    });
    // Load from activity
    ACTIVITY_DATA_KEYS.forEach(key => {
      if (activity[key] !== undefined) {
        session.data[key] = activity[key];
      }
    });
    session.data['low-complexity-current-edit-activity'] = parseInt(activityNumber);
  }

  function saveFileUploadActivityFromSession(session, activityNumber) {
    const activity = getFileUploadActivity(session, activityNumber);
    if (!activity) return;
    ACTIVITY_DATA_KEYS.forEach(key => {
      if (session.data[key] !== undefined) {
        activity[key] = session.data[key];
      } else {
        delete activity[key];
      }
    });
  }

  // True when every task list section is complete – mirrors the condition that shows
  // the "Check and send your application" button on marine-licence-start-page
function allTasksComplete(data) {
  return Boolean(
    data['low-complexity-project-name-text-input'] &&
    data['low-complexity-project-background-completed'] &&
    data['site-details-confirmed-complete']
  );
}
  

  // ==============================================================================================
  // Construction file upload helpers (file upload path — single Site 1)
  // ==============================================================================================

  // A construction drawing is required for these types of works: new construction
  // and alteration/improvement of existing works. Only one set of drawings is kept
  // per site, so either activity type triggers (and keeps) the upload cards.
  function worksNeedsDrawing(type) {
    return type === 'construction-new' || type === 'alteration-improvement';
  }

  // True if any activity in the site needs a construction drawing
  function siteHasConstructionNew(session) {
    const activities = getFileUploadActivities(session);
    return activities.some(a => worksNeedsDrawing(a['low-complexity-type-of-works']));
  }

  // Returns the construction files array, lazily seeding the first (mandatory)
  // card only when the site actually has a construction-new activity.
  function getConstructionFiles(session) {
    if (siteHasConstructionNew(session)) {
      if (!session.data['low-complexity-construction-files']) {
        session.data['low-complexity-construction-files'] = [{ fileNumber: 1 }];
      }
      return session.data['low-complexity-construction-files'];
    }
    return session.data['low-complexity-construction-files'] || [];
  }

  function clearConstructionFiles(session) {
    delete session.data['low-complexity-construction-files'];
    delete session.data['construction-delete-next'];
  }

  // The type-of-activity page is shared by the file upload and manual entry paths.
  // This returns the activity/file context for whichever path is currently editing,
  // so the "changing your activity deletes your files" flow works for both.
  function getConstructionEditContext(session) {
    if (session.data['low-complexity-site-location-method'] === 'manual-entry') {
      const siteNum = parseInt(session.data['low-complexity-manual-current-edit-site']);
      const actNum = parseInt(session.data['low-complexity-manual-current-edit-activity']);
      const sites = session.data['low-complexity-manual-sites'] || [];
      const site = sites.find(s => s.siteNumber === siteNum);
      return {
        method: 'manual-entry',
        site: site,
        activities: site ? (site.activities || []) : [],
        actNum: actNum,
        files: site ? site.constructionFiles : undefined
      };
    }
    return {
      method: 'file-upload',
      site: null,
      activities: getFileUploadActivities(session),
      actNum: parseInt(session.data['low-complexity-current-edit-activity']),
      files: session.data['low-complexity-construction-files']
    };
  }

  // Helper to redirect to the correct review page based on entry method
  function getReviewUrl(session, anchor) {
    const isManual = session.data['low-complexity-site-location-method'] === 'manual-entry';
    const base = isManual ? 'manual-entry/review-site-details' : 'review-site-details';
    if (isManual && session.data['low-complexity-manual-current-edit-site']) {
      const siteNum = session.data['low-complexity-manual-current-edit-site'];
      const actNum = session.data['low-complexity-manual-current-edit-activity'] || 1;
      return base + '#site-' + siteNum + '-activity-' + actNum;
    }
    if (!isManual && session.data['low-complexity-current-edit-activity']) {
      const actNum = session.data['low-complexity-current-edit-activity'];
      return base + '#site-' + (session.data['self-serve-active-site'] || 1) + '-activity-' + actNum;
    }
    return anchor ? base + '#' + anchor.replace('site-1', 'site-' + (session.data['self-serve-active-site'] || 1)) : base;
  }

  /////////////////////////////////////////////////////////
  //////// Site details index page (before you start)
  /////////////////////////////////////////////////////////
  router.get(`/versions/${version}/${section}/${subsection}/`, function (req, res) {
    // If user has already visited and saved site details, go straight to review page
    if (req.session.data['has-visited-site-details']) {
      // Route to the correct review page based on entry method
      if (req.session.data['low-complexity-site-location-method'] === 'manual-entry') {
        res.redirect('manual-entry/review-site-details');
      } else {
        res.redirect('review-site-details');
      }
      return;
    }
    
    // Clear any incomplete journey states when starting fresh
    // Only clear if they haven't completed and saved the journey
    if (!req.session.data['has-visited-site-details']) {
      // Clear file upload journey states
      delete req.session.data['low-complexity-site-location-method'];
      delete req.session.data['low-complexity-file-type'];
      delete req.session.data['hasUploadedSiteFile'];
    }
    
    res.render(`versions/${version}/${section}/${subsection}/index`);
  });

  // Site details index router (POST)
  router.post(`/versions/${version}/${section}/${subsection}/index-router`, function (req, res) {
    res.redirect('how-do-you-want-to-provide-site-location');
  });

  /////////////////////////////////////////////////////////
  //////// How do you want to provide site location page
  /////////////////////////////////////////////////////////
  router.get(`/versions/${version}/${section}/${subsection}/how-do-you-want-to-provide-site-location`, function (req, res) {
    res.render(`versions/${version}/${section}/${subsection}/how-do-you-want-to-provide-site-location`);
  });

  // How do you want to provide site location router (POST)
  router.post(`/versions/${version}/${section}/${subsection}/how-do-you-want-to-provide-site-location-router`, function (req, res) {
    // Clear any previous errors
    req.session.data['low-complexity-errorthispage'] = "false";

    // Check if option is selected
    if (!req.session.data['low-complexity-site-location-method']) {
      req.session.data['low-complexity-errorthispage'] = "true";
      res.redirect('how-do-you-want-to-provide-site-location');
      return;
    }

    // Route based on selection
    if (req.session.data['low-complexity-site-location-method'] === 'file-upload') {
      res.redirect('which-type-of-file');
    } else if (req.session.data['low-complexity-site-location-method'] === 'manual-entry') {
      // Manual entry - redirect to manual entry flow
      res.redirect('manual-entry/site-name?site=1');
    } else {
      res.redirect('how-do-you-want-to-provide-site-location');
    }
  });

  /////////////////////////////////////////////////////////
  //////// Which type of file page
  /////////////////////////////////////////////////////////
  router.get(`/versions/${version}/${section}/${subsection}/which-type-of-file`, function (req, res) {
    res.render(`versions/${version}/${section}/${subsection}/which-type-of-file`);
  });

  // Which type of file router (POST)
  router.post(`/versions/${version}/${section}/${subsection}/which-type-of-file-router`, function (req, res) {
    // Clear any previous errors
    req.session.data['low-complexity-file-type-errorthispage'] = "false";

    // Check if option is selected
    if (!req.session.data['low-complexity-file-type']) {
      req.session.data['low-complexity-file-type-errorthispage'] = "true";
      res.redirect('which-type-of-file');
      return;
    }

    // Route to upload file page
    res.redirect('upload-file');
  });

  /////////////////////////////////////////////////////////
  //////// Change site location page
  /////////////////////////////////////////////////////////
  router.get(`/versions/${version}/${section}/${subsection}/change-site-location`, function (req, res) {
    res.render(`versions/${version}/${section}/${subsection}/change-site-location`);
  });

  // Change site location router (POST)
  router.post(`/versions/${version}/${section}/${subsection}/change-site-location-router`, function (req, res) {
    // Set flag so we know user is changing an existing site location
    req.session.data['low-complexity-site-location-changing'] = true;
    // Clear file type selection so radios are blank
    delete req.session.data['low-complexity-file-type'];
    res.redirect('which-type-of-file');
  });

  /////////////////////////////////////////////////////////
  //////// Upload file page
  /////////////////////////////////////////////////////////
router.post(`${siteBase}/upload-file-router`, function (req, res) {
  const d = req.session.data;

  d['self-serve-sites'] = [1, 2].map(number => ({
    number,
    values: {
      'low-complexity-file-type': d['low-complexity-file-type'],
      hasUploadedSiteFile: true
    }
  }));

  selectSite(req.session, d['self-serve-sites'][0]);

  d['has-visited-site-details'] = true;

  delete d['site-details-confirmed-complete'];

  res.redirect('review-site-details');
});

  /////////////////////////////////////////////////////////
  //////// Review site details page
  /////////////////////////////////////////////////////////
  router.get(`/versions/${version}/${section}/${subsection}/review-site-details`, function (req, res) {
    // Capture the query parameter if coming from check answers
    if (req.query.camefromcheckanswers === 'true') {
      req.session.data['camefromcheckanswers'] = 'true';
    }

    // Clear validation error and radio selection on fresh load
    delete req.session.data['low-complexity-site-details-finished-error'];
    delete req.session.data['low-complexity-site-details-finished'];

    // Save any pending activity data back to the current activity being edited
    const currentEditActivity = req.session.data['low-complexity-current-edit-activity'];
    if (currentEditActivity) {
      const activities = getFileUploadActivities(req.session);
      saveFileUploadActivityFromSession(req.session, currentEditActivity);
      delete req.session.data['low-complexity-current-edit-activity'];
    }

    getFileUploadActivities(req.session);
    saveSite(req.session);
    res.render(`versions/${version}/${section}/${subsection}/review-site-details`, {
      sites: sitesFor(req.session), allComplete: reviewComplete(req.session)
    });
  });

  router.post(`${siteBase}/review-site-details-router`, function(req, res) {
    saveSite(req.session);
    const d = req.session.data;
    d['has-visited-site-details'] = true;
    const complete = reviewComplete(req.session);
    if (complete) d['site-details-confirmed-complete'] = true;
    else delete d['site-details-confirmed-complete'];
    console.log('[self-serve] Site completion:', {
      complete,
      iatComplete: Boolean(d['self-serve-iat-activity']?.type && d['self-serve-iat-activity']?.category),
      sites: sitesFor(req.session).map(site => ({ number: site.number, complete: siteComplete(site, d['self-serve-iat-activity']?.specificActivities || []), uploaded: Boolean(site.values.hasUploadedSiteFile) }))
    });
    const fromCheck = d['camefromcheckanswers'] === 'true';
    d['camefromcheckanswers'] = false;
    res.redirect(fromCheck && allTasksComplete(d) ? '../check-your-answers#site-location' : '../marine-licence-start-page');
  });

  /////////////////////////////////////////////////////////
  //////// Load activity data (file upload) - intermediary
  /////////////////////////////////////////////////////////
  router.get(`/versions/${version}/${section}/${subsection}/load-activity`, function (req, res) {
    const activityParam = req.query.activity || '1';
    const page = req.query.page;

    loadFileUploadActivityToSession(req.session, activityParam);

    res.redirect(`/versions/${version}/${section}/${subsection}/${page}`);
  });

  /////////////////////////////////////////////////////////
  //////// Add another activity (file upload)
  /////////////////////////////////////////////////////////
  router.get(`/versions/${version}/${section}/${subsection}/add-activity`, function (req, res) {
    const activities = getFileUploadActivities(req.session);
    const activityNumber = activities.length + 1;
    activities.push({ activityNumber: activityNumber });
    // New incomplete activity means site details are no longer confirmed complete
    delete req.session.data['site-details-confirmed-complete'];
    res.redirect(`/versions/${version}/${section}/${subsection}/review-site-details#site-1-activity-${activityNumber}`);
  });

  /////////////////////////////////////////////////////////
  //////// Delete activity (file upload)
  /////////////////////////////////////////////////////////
  router.get(`/versions/${version}/${section}/${subsection}/delete-activity`, function (req, res) {
    const activityParam = req.query.activity;
    const activities = getFileUploadActivities(req.session);
    const activity = activities.find(a => a.activityNumber === parseInt(activityParam));
    if (!activity) {
      return res.redirect(`/versions/${version}/${section}/${subsection}/review-site-details`);
    }
    // Deleting the last drawing-needing activity also removes the site's drawings —
    // warn the user on this confirmation page.
    const otherNeedsDrawing = activities.some(a =>
      a.activityNumber !== activity.activityNumber &&
      worksNeedsDrawing(a['low-complexity-type-of-works']));
    const hasFiles = (req.session.data['low-complexity-construction-files'] || []).length > 0;
    const alsoDeletesDrawings = worksNeedsDrawing(activity['low-complexity-type-of-works']) && !otherNeedsDrawing && hasFiles;
    res.render(`versions/${version}/${section}/${subsection}/delete-activity`, {
      activity: activity,
      siteNumber: 1,
      alsoDeletesDrawings: alsoDeletesDrawings
    });
  });

  router.post(`/versions/${version}/${section}/${subsection}/delete-activity-router`, function (req, res) {
    const activityParam = req.body['activity-number'];
    if (activityParam) {
      const activities = getFileUploadActivities(req.session);
      const index = activities.findIndex(a => a.activityNumber === parseInt(activityParam));
      if (index > -1) {
        activities.splice(index, 1);
        // Renumber remaining activities
        activities.forEach((act, i) => {
          act.activityNumber = i + 1;
        });
      }
    }
    // If the site no longer has a drawing-needing activity, drop any uploaded
    // drawings so they don't linger and reappear if a construction activity is re-added.
    if (!siteHasConstructionNew(req.session)) {
      clearConstructionFiles(req.session);
    }
    res.redirect(`/versions/${version}/${section}/${subsection}/review-site-details`);
  });

  /////////////////////////////////////////////////////////
  //////// Construction file upload cards (file upload path)
  /////////////////////////////////////////////////////////

  // Upload construction drawing page
  router.get(`/versions/${version}/${section}/${subsection}/construction-upload`, function (req, res) {
    const fileNumber = parseInt(req.query.file) || 1;
    const files = getConstructionFiles(req.session);
    const file = files.find(f => f.fileNumber === fileNumber) || {};
    res.render(`versions/${version}/${section}/${subsection}/construction-upload`, {
      siteNumber: 1,
      fileNumber: fileNumber,
      filename: file.filename
    });
  });

  // Upload construction drawing router (POST) — fakes an uploaded file
  router.post(`/versions/${version}/${section}/${subsection}/construction-upload-router`, function (req, res) {
    const fileNumber = parseInt(req.body['file-number']) || 1;
    const files = getConstructionFiles(req.session);
    const file = files.find(f => f.fileNumber === fileNumber);
    if (file) {
      file.filename = 'tech-drawing.pdf';
    }
    res.redirect(`/versions/${version}/${section}/${subsection}/review-site-details#site-1-construction-file-${fileNumber}`);
  });

  // Add another construction file upload card
  router.get(`/versions/${version}/${section}/${subsection}/add-construction-file`, function (req, res) {
    const files = getConstructionFiles(req.session);
    const fileNumber = files.length + 1;
    files.push({ fileNumber: fileNumber });
    // New incomplete card means site details are no longer confirmed complete
    delete req.session.data['site-details-confirmed-complete'];
    res.redirect(`/versions/${version}/${section}/${subsection}/review-site-details#site-1-construction-file-${fileNumber}`);
  });

  // Delete construction file upload card — confirmation page
  router.get(`/versions/${version}/${section}/${subsection}/delete-construction-file`, function (req, res) {
    const fileNumber = parseInt(req.query.file);
    const files = getConstructionFiles(req.session);
    const file = files.find(f => f.fileNumber === fileNumber);
    if (!file) {
      return res.redirect(`/versions/${version}/${section}/${subsection}/review-site-details`);
    }
    res.render(`versions/${version}/${section}/${subsection}/delete-construction-file`, {
      siteNumber: 1,
      fileNumber: fileNumber,
      filename: file.filename
    });
  });

  router.post(`/versions/${version}/${section}/${subsection}/delete-construction-file-router`, function (req, res) {
    const fileNumber = parseInt(req.body['file-number']);
    if (fileNumber) {
      const files = getConstructionFiles(req.session);
      const index = files.findIndex(f => f.fileNumber === fileNumber);
      if (index > -1) {
        files.splice(index, 1);
        // Renumber remaining cards
        files.forEach((f, i) => { f.fileNumber = i + 1; });
      }
    }
    res.redirect(`/versions/${version}/${section}/${subsection}/review-site-details`);
  });

  // Delete-on-change confirmation page (shared by both paths)
  router.get(`/versions/${version}/${section}/${subsection}/delete-construction-files-on-change`, function (req, res) {
    const ctx = getConstructionEditContext(req.session);
    res.render(`versions/${version}/${section}/${subsection}/delete-construction-files-on-change`, {
      siteNumber: ctx.method === 'manual-entry' ? (ctx.site ? ctx.site.siteNumber : '') : 1
    });
  });

  // Delete-on-change confirmation — Yes, delete files (method-aware)
  router.post(`/versions/${version}/${section}/${subsection}/delete-construction-files-on-change-router`, function (req, res) {
    const ctx = getConstructionEditContext(req.session);
    // Capture the onward URL before clearing (clearConstructionFiles also wipes it)
    const next = req.session.data['construction-delete-next'] || 'review-site-details';
    if (ctx.method === 'manual-entry') {
      if (ctx.site) delete ctx.site.constructionFiles;
      delete req.session.data['construction-delete-next'];
    } else {
      clearConstructionFiles(req.session);
    }
    res.redirect(next);
  });

  // Delete-on-change confirmation — Cancel (courtesy: go back a page to
  // type-of-activity with the original "Construction of new works" restored)
  router.get(`/versions/${version}/${section}/${subsection}/delete-construction-files-on-change-cancel`, function (req, res) {
    const ctx = getConstructionEditContext(req.session);
    if (ctx.method === 'manual-entry') {
      // Reload the manual site's activity so the type-of-works reverts to construction-new
      const activity = ctx.activities.find(a => a.activityNumber === ctx.actNum);
      if (activity) {
        ACTIVITY_DATA_KEYS.forEach(key => { delete req.session.data[key]; });
        ACTIVITY_DATA_KEYS.forEach(key => {
          if (activity[key] !== undefined) req.session.data[key] = activity[key];
        });
      }
    } else {
      const currentEditActivity = req.session.data['low-complexity-current-edit-activity'];
      if (currentEditActivity) {
        loadFileUploadActivityToSession(req.session, currentEditActivity);
      }
    }
    delete req.session.data['construction-delete-next'];
    res.redirect('type-of-activity');
  });

  /////////////////////////////////////////////////////////
  //////// Site name page
  /////////////////////////////////////////////////////////
  router.get(`/versions/${version}/${section}/${subsection}/site-name`, function (req, res) {
    // Clear any previous errors
    req.session.data['low-complexity-site-name-errorthispage'] = "false";
    res.render(`versions/${version}/${section}/${subsection}/site-name`);
  });

  // Site name router (POST)
  router.post(`/versions/${version}/${section}/${subsection}/site-name-router`, function (req, res) {
    // Clear any previous errors
    req.session.data['low-complexity-site-name-errorthispage'] = "false";

    // Check if site name is entered
    if (!req.session.data['low-complexity-site-name'] || req.session.data['low-complexity-site-name'].trim() === '') {
      req.session.data['low-complexity-site-name-errorthispage'] = "true";
      res.redirect('site-name');
      return;
    }

    // Mark as completed and redirect to review page
    req.session.data['low-complexity-site-name-completed'] = true;
    res.redirect(getReviewUrl(req.session, 'site-1'));
  });

  /////////////////////////////////////////////////////////
  //////// Type of activity page
  /////////////////////////////////////////////////////////
  router.get(`/versions/${version}/${section}/${subsection}/type-of-activity`, function (req, res) {
    // Clear any previous errors
    req.session.data['low-complexity-type-of-activity-errorthispage'] = "false";
    delete req.session.data['low-complexity-type-of-activity-error'];
    delete req.session.data['low-complexity-type-of-works-error'];
    delete req.session.data['low-complexity-deposit-type-error'];
    delete req.session.data['low-complexity-removal-type-error'];
    res.render(`versions/${version}/${section}/${subsection}/type-of-activity`);
  });

  // Type of activity router (POST)
  router.post(`/versions/${version}/${section}/${subsection}/type-of-activity-router`, function (req, res) {
    // Clear any previous errors
    req.session.data['low-complexity-type-of-activity-errorthispage'] = "false";
    delete req.session.data['low-complexity-type-of-activity-error'];
    delete req.session.data['low-complexity-type-of-works-error'];
    delete req.session.data['low-complexity-deposit-type-error'];
    delete req.session.data['low-complexity-removal-type-error'];

    // Capture whether the activity being edited previously needed a construction
    // drawing — its old value still lives in the activities array (session is
    // only saved back to the array on the review page). Works for both paths.
    const editContext = getConstructionEditContext(req.session);
    const editingActivity = editContext.activities.find(a => a.activityNumber === editContext.actNum);
    const oldNeededDrawing = editingActivity && worksNeedsDrawing(editingActivity['low-complexity-type-of-works']);

    // Detect changes in sub-types to clear page 2 data when sub-type changes
    const previousTypeOfActivity = req.session.data['low-complexity-type-of-activity-previous'];
    const currentTypeOfActivity = req.session.data['low-complexity-type-of-activity'];
    const previousTypeOfWorks = req.session.data['low-complexity-type-of-works-previous'];
    const currentTypeOfWorks = req.session.data['low-complexity-type-of-works'];
    const previousDepositType = req.session.data['low-complexity-deposit-type-previous'];
    const currentDepositType = req.session.data['low-complexity-deposit-type'];
    const previousRemovalType = req.session.data['low-complexity-removal-type-previous'];
    const currentRemovalType = req.session.data['low-complexity-removal-type'];

    // If top-level activity type changed, clear completed flag (page 2 data gets cleared below per category)
    if (previousTypeOfActivity && currentTypeOfActivity && previousTypeOfActivity !== currentTypeOfActivity) {
      delete req.session.data['low-complexity-type-of-activity-completed'];
    }

    // If construction sub-type changed, clear construction structures and completed flag
    if (previousTypeOfWorks && currentTypeOfWorks && previousTypeOfWorks !== currentTypeOfWorks) {
      delete req.session.data['low-complexity-construction-structures'];
      delete req.session.data['low-complexity-construction-structures-other-details'];
      delete req.session.data['low-complexity-type-of-activity-completed'];
    }

    // If deposit sub-type changed, clear deposit substances/objects and completed flag
    if (previousDepositType && currentDepositType && previousDepositType !== currentDepositType) {
      delete req.session.data['low-complexity-deposit-substances-objects'];
      delete req.session.data['low-complexity-deposit-substances-objects-other-details'];
      delete req.session.data['low-complexity-type-of-activity-completed'];
    }

    // If removal sub-type changed, clear removal substances/objects and completed flag
    if (previousRemovalType && currentRemovalType && previousRemovalType !== currentRemovalType) {
      delete req.session.data['low-complexity-removal-substances-objects'];
      delete req.session.data['low-complexity-removal-substances-objects-other-details'];
      delete req.session.data['low-complexity-type-of-activity-completed'];
    }

    let hasErrors = false;

    // Validate type of activity is selected
    if (!req.session.data['low-complexity-type-of-activity']) {
      req.session.data['low-complexity-type-of-activity-error'] = "Select a type of activity";
      hasErrors = true;
    } else if (req.session.data['low-complexity-type-of-activity'] === 'construction') {
      // If construction is selected, validate that a radio button is selected
      if (!req.session.data['low-complexity-type-of-works']) {
        req.session.data['low-complexity-type-of-works-error'] = "Select the type of works";
        hasErrors = true;
      }
      // Clear deposit and removal types and related data
      delete req.session.data['low-complexity-deposit-type'];
      delete req.session.data['low-complexity-deposit-substances-objects'];
      delete req.session.data['low-complexity-deposit-substances-objects-other-details'];
      delete req.session.data['low-complexity-removal-type'];
      delete req.session.data['low-complexity-removal-substances-objects'];
      delete req.session.data['low-complexity-removal-substances-objects-other-details'];
    } else if (req.session.data['low-complexity-type-of-activity'] === 'deposit') {
      // If deposit is selected, validate that a deposit type is selected
      if (!req.session.data['low-complexity-deposit-type']) {
        req.session.data['low-complexity-deposit-type-error'] = "Select the type of deposit";
        hasErrors = true;
      }
      // Clear construction and removal types and related data
      delete req.session.data['low-complexity-type-of-works'];
      delete req.session.data['low-complexity-construction-structures'];
      delete req.session.data['low-complexity-construction-structures-other-details'];
      delete req.session.data['low-complexity-removal-type'];
      delete req.session.data['low-complexity-removal-substances-objects'];
      delete req.session.data['low-complexity-removal-substances-objects-other-details'];
    } else if (req.session.data['low-complexity-type-of-activity'] === 'removal') {
      // If removal is selected, validate that a removal type is selected
      if (!req.session.data['low-complexity-removal-type']) {
        req.session.data['low-complexity-removal-type-error'] = "Select the type of removal";
        hasErrors = true;
      }
      // Clear construction and deposit types and related data
      delete req.session.data['low-complexity-type-of-works'];
      delete req.session.data['low-complexity-construction-structures'];
      delete req.session.data['low-complexity-construction-structures-other-details'];
      delete req.session.data['low-complexity-deposit-type'];
      delete req.session.data['low-complexity-deposit-substances-objects'];
      delete req.session.data['low-complexity-deposit-substances-objects-other-details'];
    } else {
      // If other type, clear all sub-types and related data
      delete req.session.data['low-complexity-type-of-works'];
      delete req.session.data['low-complexity-construction-structures'];
      delete req.session.data['low-complexity-construction-structures-other-details'];
      delete req.session.data['low-complexity-deposit-type'];
      delete req.session.data['low-complexity-deposit-substances-objects'];
      delete req.session.data['low-complexity-deposit-substances-objects-other-details'];
      delete req.session.data['low-complexity-removal-type'];
      delete req.session.data['low-complexity-removal-substances-objects'];
      delete req.session.data['low-complexity-removal-substances-objects-other-details'];
    }

    if (hasErrors) {
      req.session.data['low-complexity-type-of-activity-errorthispage'] = "true";
      res.redirect('type-of-activity');
      return;
    }

    // Store current values as previous for next comparison
    req.session.data['low-complexity-type-of-activity-previous'] = req.session.data['low-complexity-type-of-activity'];
    req.session.data['low-complexity-type-of-works-previous'] = req.session.data['low-complexity-type-of-works'];
    req.session.data['low-complexity-deposit-type-previous'] = req.session.data['low-complexity-deposit-type'];
    req.session.data['low-complexity-removal-type-previous'] = req.session.data['low-complexity-removal-type'];

    // Work out where the change would normally take the user next
    let nextUrl;
    if (req.session.data['low-complexity-type-of-activity'] === 'construction') {
      nextUrl = 'construction-structures';
    } else if (req.session.data['low-complexity-type-of-activity'] === 'deposit') {
      nextUrl = 'deposit-substances-objects';
    } else if (req.session.data['low-complexity-type-of-activity'] === 'removal') {
      nextUrl = 'removal-substances-objects';
    } else {
      // Mark as completed and go to review page for other activities
      req.session.data['low-complexity-type-of-activity-completed'] = true;
      nextUrl = getReviewUrl(req.session, 'site-1-activity-1');
    }

    // If the activity previously needed a construction drawing and is being changed
    // to one that doesn't, leaving the site with no drawing-needing activity while
    // uploaded drawings exist, warn the user their files will be deleted first.
    const newTypeOfWorks = req.session.data['low-complexity-type-of-works'];
    if (oldNeededDrawing && !worksNeedsDrawing(newTypeOfWorks)) {
      const otherNeedsDrawing = editContext.activities.some(a =>
        a.activityNumber !== editContext.actNum &&
        worksNeedsDrawing(a['low-complexity-type-of-works']));
      const hasFiles = editContext.files && editContext.files.length > 0;
      if (!otherNeedsDrawing && hasFiles) {
        req.session.data['construction-delete-next'] = nextUrl;
        return res.redirect('delete-construction-files-on-change');
      }
    }

    res.redirect(nextUrl);
  });

  /////////////////////////////////////////////////////////
  //////// Construction structures page
  /////////////////////////////////////////////////////////
  router.get(`/versions/${version}/${section}/${subsection}/construction-structures`, function (req, res) {
    // Clear any previous errors
    req.session.data['low-complexity-construction-structures-errorthispage'] = "false";
    req.session.data['low-complexity-construction-structures-errortypeone'] = "false";
    req.session.data['low-complexity-construction-structures-errortypetwo'] = "false";
    delete req.session.data['low-complexity-construction-structures-error'];
    res.render(`versions/${version}/${section}/${subsection}/construction-structures`);
  });

  // Construction structures router (POST)
  router.post(`/versions/${version}/${section}/${subsection}/construction-structures-router`, function (req, res) {
    // Clear any previous errors
    req.session.data['low-complexity-construction-structures-errorthispage'] = "false";
    req.session.data['low-complexity-construction-structures-errortypeone'] = "false";
    req.session.data['low-complexity-construction-structures-errortypetwo'] = "false";
    delete req.session.data['low-complexity-construction-structures-error'];

    // Validate at least one structure is selected
    if (!req.session.data['low-complexity-construction-structures'] || req.session.data['low-complexity-construction-structures'].length === 0) {
      req.session.data['low-complexity-construction-structures-errorthispage'] = "true";
      req.session.data['low-complexity-construction-structures-errortypeone'] = "true";
      req.session.data['low-complexity-construction-structures-error'] = "Select at least one type of structure";
      res.redirect('construction-structures');
      return;
    }

    // Check if "other-structures" is selected and validate textarea
    const structures = req.session.data['low-complexity-construction-structures'];
    const isOtherSelected = Array.isArray(structures) && structures.includes('other-structures');
    
    if (isOtherSelected) {
      const otherDetails = req.session.data['low-complexity-construction-structures-other-details'];
      if (!otherDetails || otherDetails.trim() === '') {
        req.session.data['low-complexity-construction-structures-errorthispage'] = "true";
        req.session.data['low-complexity-construction-structures-errortypetwo'] = "true";
        res.redirect('construction-structures');
        return;
      }
    }

    // Mark as completed and redirect to review page
    req.session.data['low-complexity-type-of-activity-completed'] = true;
    res.redirect(getReviewUrl(req.session, 'site-1-activity-1'));
  });

  /////////////////////////////////////////////////////////
  //////// Deposit substances/objects page
  /////////////////////////////////////////////////////////
  router.get(`/versions/${version}/${section}/${subsection}/deposit-substances-objects`, function (req, res) {
    // Clear any previous errors
    req.session.data['low-complexity-deposit-substances-objects-errorthispage'] = "false";
    req.session.data['low-complexity-deposit-substances-objects-errortypeone'] = "false";
    req.session.data['low-complexity-deposit-substances-objects-errortypetwo'] = "false";
    delete req.session.data['low-complexity-deposit-substances-objects-error'];
    res.render(`versions/${version}/${section}/${subsection}/deposit-substances-objects`);
  });

  // Deposit substances/objects router (POST)
  router.post(`/versions/${version}/${section}/${subsection}/deposit-substances-objects-router`, function (req, res) {
    // Clear any previous errors
    req.session.data['low-complexity-deposit-substances-objects-errorthispage'] = "false";
    req.session.data['low-complexity-deposit-substances-objects-errortypeone'] = "false";
    req.session.data['low-complexity-deposit-substances-objects-errortypetwo'] = "false";
    delete req.session.data['low-complexity-deposit-substances-objects-error'];

    // Validate at least one item is selected
    if (!req.session.data['low-complexity-deposit-substances-objects'] || req.session.data['low-complexity-deposit-substances-objects'].length === 0) {
      req.session.data['low-complexity-deposit-substances-objects-errorthispage'] = "true";
      req.session.data['low-complexity-deposit-substances-objects-errortypeone'] = "true";
      req.session.data['low-complexity-deposit-substances-objects-error'] = "Select at least one type of substance or object";
      res.redirect('deposit-substances-objects');
      return;
    }

    // Check if "other-deposits" is selected and validate textarea
    const deposits = req.session.data['low-complexity-deposit-substances-objects'];
    const isOtherSelected = Array.isArray(deposits) && deposits.includes('other-deposits');
    
    if (isOtherSelected) {
      const otherDetails = req.session.data['low-complexity-deposit-substances-objects-other-details'];
      if (!otherDetails || otherDetails.trim() === '') {
        req.session.data['low-complexity-deposit-substances-objects-errorthispage'] = "true";
        req.session.data['low-complexity-deposit-substances-objects-errortypetwo'] = "true";
        res.redirect('deposit-substances-objects');
        return;
      }
    }

    // Mark as completed and redirect to review page
    req.session.data['low-complexity-type-of-activity-completed'] = true;
    res.redirect(getReviewUrl(req.session, 'site-1-activity-1'));
  });

  /////////////////////////////////////////////////////////
  //////// Removal substances/objects page
  /////////////////////////////////////////////////////////
  router.get(`/versions/${version}/${section}/${subsection}/removal-substances-objects`, function (req, res) {
    // Clear any previous errors
    req.session.data['low-complexity-removal-substances-objects-errorthispage'] = "false";
    req.session.data['low-complexity-removal-substances-objects-errortypeone'] = "false";
    req.session.data['low-complexity-removal-substances-objects-errortypetwo'] = "false";
    delete req.session.data['low-complexity-removal-substances-objects-error'];
    res.render(`versions/${version}/${section}/${subsection}/removal-substances-objects`);
  });

  // Removal substances/objects router (POST)
  router.post(`/versions/${version}/${section}/${subsection}/removal-substances-objects-router`, function (req, res) {
    // Clear any previous errors
    req.session.data['low-complexity-removal-substances-objects-errorthispage'] = "false";
    req.session.data['low-complexity-removal-substances-objects-errortypeone'] = "false";
    req.session.data['low-complexity-removal-substances-objects-errortypetwo'] = "false";
    delete req.session.data['low-complexity-removal-substances-objects-error'];

    // Validate at least one item is selected
    if (!req.session.data['low-complexity-removal-substances-objects'] || req.session.data['low-complexity-removal-substances-objects'].length === 0) {
      req.session.data['low-complexity-removal-substances-objects-errorthispage'] = "true";
      req.session.data['low-complexity-removal-substances-objects-errortypeone'] = "true";
      req.session.data['low-complexity-removal-substances-objects-error'] = "Select at least one substance or object";
      res.redirect('removal-substances-objects');
      return;
    }

    // Check if "other-substances-objects" is selected and validate textarea
    const substances = req.session.data['low-complexity-removal-substances-objects'];
    const isOtherSelected = Array.isArray(substances) && substances.includes('other-substances-objects');
    
    if (isOtherSelected) {
      const otherDetails = req.session.data['low-complexity-removal-substances-objects-other-details'];
      if (!otherDetails || otherDetails.trim() === '') {
        req.session.data['low-complexity-removal-substances-objects-errorthispage'] = "true";
        req.session.data['low-complexity-removal-substances-objects-errortypetwo'] = "true";
        res.redirect('removal-substances-objects');
        return;
      }
    }

    // Mark as completed and redirect to review page
    req.session.data['low-complexity-type-of-activity-completed'] = true;
    res.redirect(getReviewUrl(req.session, 'site-1-activity-1'));
  });

  /////////////////////////////////////////////////////////
  //////// Activity description page
  /////////////////////////////////////////////////////////
  router.get(`/versions/${version}/${section}/${subsection}/activity-description`, function (req, res) {
    // Clear any previous errors
    req.session.data['low-complexity-activity-description-errorthispage'] = "false";
    res.render(`versions/${version}/${section}/${subsection}/activity-description`);
  });

  // Activity description router (POST)
  router.post(`/versions/${version}/${section}/${subsection}/activity-description-router`, function (req, res) {
    // Validate activity description
    if (!req.session.data['low-complexity-activity-description'] || req.session.data['low-complexity-activity-description'].trim() === '') {
      req.session.data['low-complexity-activity-description-errorthispage'] = "true";
      res.redirect('activity-description');
      return;
    }

    // Clear errors and mark as completed
    req.session.data['low-complexity-activity-description-errorthispage'] = "false";
    req.session.data['low-complexity-activity-description-completed'] = true;
    if (req.session.data['low-complexity-site-location-method'] !== 'manual-entry') {
      getFileUploadActivities(req.session);
      saveFileUploadActivityFromSession(req.session, 1);
      saveSite(req.session);
    }
    res.redirect(getReviewUrl(req.session, 'site-1-activity-1'));
  });

  /////////////////////////////////////////////////////////
  //////// Duration page
  /////////////////////////////////////////////////////////
  router.get(`/versions/${version}/${section}/${subsection}/duration`, function (req, res) {
    // Clear any previous errors
    req.session.data['low-complexity-site-duration-errorthispage'] = "false";
    req.session.data['low-complexity-site-duration-years-error'] = "false";
    req.session.data['low-complexity-site-duration-months-error'] = "false";
    req.session.data['low-complexity-site-duration-zero-error'] = "false";
    res.render(`versions/${version}/${section}/${subsection}/duration`);
  });

  // Duration router (POST)
  router.post(`/versions/${version}/${section}/${subsection}/duration-router`, function (req, res) {
    // Clear any previous errors
    req.session.data['low-complexity-site-duration-errorthispage'] = "false";
    req.session.data['low-complexity-site-duration-years-error'] = "false";
    req.session.data['low-complexity-site-duration-months-error'] = "false";
    req.session.data['low-complexity-site-duration-zero-error'] = "false";

    let hasErrors = false;

    // Check if both fields are empty or missing
    const yearsEmpty = !req.session.data['low-complexity-site-duration-years'] || req.session.data['low-complexity-site-duration-years'].trim() === '';
    const monthsEmpty = !req.session.data['low-complexity-site-duration-months'] || req.session.data['low-complexity-site-duration-months'].trim() === '';

    if (yearsEmpty) {
      req.session.data['low-complexity-site-duration-years-error'] = "true";
      hasErrors = true;
    }

    if (monthsEmpty) {
      req.session.data['low-complexity-site-duration-months-error'] = "true";
      hasErrors = true;
    }

    if (hasErrors) {
      req.session.data['low-complexity-site-duration-errorthispage'] = "true";
      res.redirect('duration');
      return;
    }

    // Check if both fields are 0
    if (req.session.data['low-complexity-site-duration-years'].trim() === '0' && req.session.data['low-complexity-site-duration-months'].trim() === '0') {
      req.session.data['low-complexity-site-duration-errorthispage'] = "true";
      req.session.data['low-complexity-site-duration-years-error'] = "true";
      req.session.data['low-complexity-site-duration-months-error'] = "true";
      req.session.data['low-complexity-site-duration-zero-error'] = "true";
      res.redirect('duration');
      return;
    }

    // Mark as completed and redirect to review page
    req.session.data['low-complexity-site-duration-completed'] = true;
    res.redirect(getReviewUrl(req.session, 'site-1-activity-1'));
  });

  /////////////////////////////////////////////////////////
  //////// Date completed by page
  /////////////////////////////////////////////////////////
  router.get(`/versions/${version}/${section}/${subsection}/date-completed-by`, function (req, res) {
    // Clear any previous errors
    req.session.data['low-complexity-date-completed-by-errorthispage'] = "false";
    req.session.data['low-complexity-date-completed-by-errortypeone'] = "false";
    req.session.data['low-complexity-date-completed-by-errortypetwo'] = "false";
    res.render(`versions/${version}/${section}/${subsection}/date-completed-by`);
  });

  // Date completed by router (POST)
  router.post(`/versions/${version}/${section}/${subsection}/date-completed-by-router`, function (req, res) {
    // Clear any previous errors
    req.session.data['low-complexity-date-completed-by-errorthispage'] = "false";
    req.session.data['low-complexity-date-completed-by-errortypeone'] = "false";
    req.session.data['low-complexity-date-completed-by-errortypetwo'] = "false";

    // Validate radio selection
    if (!req.session.data['low-complexity-date-completed-by']) {
      req.session.data['low-complexity-date-completed-by-errorthispage'] = "true";
      req.session.data['low-complexity-date-completed-by-errortypeone'] = "true";
      res.redirect('date-completed-by');
      return;
    }

    // If Yes is selected, validate textarea
    if (req.session.data['low-complexity-date-completed-by'] === 'Yes') {
      if (!req.session.data['low-complexity-date-completed-by-details'] || req.session.data['low-complexity-date-completed-by-details'].trim() === '') {
        req.session.data['low-complexity-date-completed-by-errorthispage'] = "true";
        req.session.data['low-complexity-date-completed-by-errortypetwo'] = "true";
        res.redirect('date-completed-by');
        return;
      }
    }

    // Mark as completed and redirect to review page
    req.session.data['low-complexity-date-completed-by-completed'] = true;
    res.redirect(getReviewUrl(req.session, 'site-1-activity-1'));
  });

  /////////////////////////////////////////////////////////
  //////// Months of activity page
  /////////////////////////////////////////////////////////
  router.get(`/versions/${version}/${section}/${subsection}/months-of-activity`, function (req, res) {
    // Clear any previous errors
    req.session.data['low-complexity-months-of-activity-errorthispage'] = "false";
    req.session.data['low-complexity-months-of-activity-errortypeone'] = "false";
    req.session.data['low-complexity-months-of-activity-errortypetwo'] = "false";
    res.render(`versions/${version}/${section}/${subsection}/months-of-activity`);
  });

  // Months of activity router (POST)
  router.post(`/versions/${version}/${section}/${subsection}/months-of-activity-router`, function (req, res) {
    // Clear any previous errors
    req.session.data['low-complexity-months-of-activity-errorthispage'] = "false";
    req.session.data['low-complexity-months-of-activity-errortypeone'] = "false";
    req.session.data['low-complexity-months-of-activity-errortypetwo'] = "false";

    // Validate radio selection
    if (!req.session.data['low-complexity-months-of-activity']) {
      req.session.data['low-complexity-months-of-activity-errorthispage'] = "true";
      req.session.data['low-complexity-months-of-activity-errortypeone'] = "true";
      res.redirect('months-of-activity');
      return;
    }

    // If Yes is selected, validate textarea
    if (req.session.data['low-complexity-months-of-activity'] === 'Yes') {
      if (!req.session.data['low-complexity-months-of-activity-details'] || req.session.data['low-complexity-months-of-activity-details'].trim() === '') {
        req.session.data['low-complexity-months-of-activity-errorthispage'] = "true";
        req.session.data['low-complexity-months-of-activity-errortypetwo'] = "true";
        res.redirect('months-of-activity');
        return;
      }
    }

    // Mark as completed and redirect to review page
    req.session.data['low-complexity-months-of-activity-completed'] = true;
    res.redirect(getReviewUrl(req.session, 'site-1-activity-1'));
  });

  /////////////////////////////////////////////////////////
  //////// Working hours page
  /////////////////////////////////////////////////////////
  router.get(`/versions/${version}/${section}/${subsection}/working-hours`, function (req, res) {
    // Clear any previous errors
    req.session.data['low-complexity-working-hours-errorthispage'] = "false";
    res.render(`versions/${version}/${section}/${subsection}/working-hours`);
  });

  // Working hours router (POST)
  router.post(`/versions/${version}/${section}/${subsection}/working-hours-router`, function (req, res) {
    // Clear any previous errors
    req.session.data['low-complexity-working-hours-errorthispage'] = "false";

    // Check if working hours is entered
    if (!req.session.data['low-complexity-working-hours'] || req.session.data['low-complexity-working-hours'].trim() === '') {
      req.session.data['low-complexity-working-hours-errorthispage'] = "true";
      res.redirect('working-hours');
      return;
    }

    // Mark as completed and redirect to review page
    req.session.data['low-complexity-working-hours-completed'] = true;
    res.redirect(getReviewUrl(req.session, 'site-1-activity-1'));
  });

  /////////////////////////////////////////////////////////
  //////// Impacts page
  /////////////////////////////////////////////////////////
  router.get(`/versions/${version}/${section}/${subsection}/impacts`, function (req, res) {
    // Clear any previous errors
    req.session.data['low-complexity-impacts-errorthispage'] = "false";
    res.render(`versions/${version}/${section}/${subsection}/impacts`);
  });

  // Impacts router (POST)
  router.post(`/versions/${version}/${section}/${subsection}/impacts-router`, function (req, res) {
    // Clear any previous errors
    req.session.data['low-complexity-impacts-errorthispage'] = "false";

    // Check if impacts is entered
    if (!req.session.data['low-complexity-impacts'] || req.session.data['low-complexity-impacts'].trim() === '') {
      req.session.data['low-complexity-impacts-errorthispage'] = "true";
      res.redirect('impacts');
      return;
    }

    // Mark as completed and redirect to review page
    req.session.data['low-complexity-impacts-completed'] = true;
    res.redirect(getReviewUrl(req.session, 'site-1-activity-1'));
  });

  /////////////////////////////////////////////////////////
  //////// Delete all sites page
  /////////////////////////////////////////////////////////
  router.get(`/versions/${version}/${section}/${subsection}/delete-all-sites`, function (req, res) {
    res.render(`versions/${version}/${section}/${subsection}/delete-all-sites`);
  });

  // Delete all sites router (POST)
  router.post(`/versions/${version}/${section}/${subsection}/delete-all-sites-router`, function (req, res) {
    delete req.session.data['self-serve-sites'];
    delete req.session.data['self-serve-active-site'];
    delete req.session.data['self-serve-specific-activities'];
    // Clear all site details data

    // File upload journey data
    delete req.session.data['low-complexity-site-location-method'];
    delete req.session.data['low-complexity-file-type'];
    delete req.session.data['hasUploadedSiteFile'];

    // Site name
    delete req.session.data['low-complexity-site-name'];
    delete req.session.data['low-complexity-site-name-completed'];

    // File upload activities array
    delete req.session.data['low-complexity-file-upload-activities'];
    delete req.session.data['low-complexity-current-edit-activity'];

    // Construction file uploads
    delete req.session.data['low-complexity-construction-files'];
    delete req.session.data['construction-delete-next'];

    // Flat activity session keys
    ACTIVITY_DATA_KEYS.forEach(key => {
      delete req.session.data[key];
    });

    // Overall completion flags
    delete req.session.data['has-visited-site-details'];
    delete req.session.data['site-details-confirmed-complete'];
    delete req.session.data['low-complexity-site-details-finished'];

    // Clear MPP v1 data since site details are being deleted
    delete req.session.data['marine-plan-policy-s-acc-1-completed'];
    delete req.session.data['marine-plan-policy-s-bio-1-completed'];
    delete req.session.data['marine-plan-policy-s-agg-4-completed'];
    delete req.session.data['marine-plan-policy-s-emp-1-completed'];
    delete req.session.data['marine-plan-policy-s-uwn-2-completed'];

    // Clear MPP v2 data
    ['s-acc-1', 's-bio-1', 's-agg-4', 's-emp-1', 's-uwn-2'].forEach(function (key) {
      delete req.session.data['marine-plan-policy-v2-' + key + '-completed'];
      delete req.session.data['marine-plan-policy-v2-' + key + '-text'];
    });
    delete req.session.data['marine-plan-policies-v2-completed-count'];
    delete req.session.data['marine-plan-policies-v2-not-started-count'];
    // Clear MPP v3 data, including supporting documents
    ['s-acc-1', 's-bio-1', 's-agg-4', 's-emp-1', 's-uwn-2'].forEach(function (key) {
      delete req.session.data['marine-plan-policy-v3-' + key + '-completed'];
      delete req.session.data['marine-plan-policy-v3-' + key + '-text'];
      delete req.session.data['marine-plan-policy-v3-' + key + '-evidence'];
    });
    delete req.session.data['marine-plan-policies-v3-completed-count'];
    delete req.session.data['marine-plan-policies-v3-not-started-count'];
    delete req.session.data['mpp-v3-documents'];

    // Reset the "MPPs previously unlocked" flag now that MPP data is wiped
    delete req.session.data['mpp-previously-unlocked'];

    // Redirect to task list
    res.redirect('../marine-licence-start-page');
  });

};

