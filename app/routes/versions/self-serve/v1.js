
module.exports = function (router) {

  const version = "self-serve";
  const section = "v1";

  // Simulate IAT answers for the prototype
router.get(`/versions/${version}/${section}/start`, function (req, res) {

    req.session.data['self-serve-iat-activity'] = {
        type: 'Construction',
        category: 'Maintenance of existing structures or assets',
        specificActivities: [
            'Scaffolding or access towers',
            'Re-painting of existing structures or assets'
        ]
    };

    res.render(`versions/${version}/${section}/start`);

});

  // SIGN IN

  router.post(`/versions/${version}/${section}/sign-in-router`, function (req, res) {

    const gotoPage = req.session.data['goto'];

    if (req.session.data['user_type'] === 'organisation') {

      delete req.session.data['changing-organisation'];

      if (gotoPage) {
        req.session.data['goto-after-org-selector'] = gotoPage;
      }

      res.redirect('organisation-selector');

    } else {

      if (gotoPage === 'homepage') {
        delete req.session.data['goto'];
        res.redirect('homepage');
      } else {
        res.redirect('application-name-start');
      }

    }

  });


  // APPLICATION NAME

  router.get(`/versions/${version}/${section}/application-name-start`, function (req, res) {

    req.session.data['errorthispage'] = "false";
    req.session.data['errortypeone'] = "false";

    res.render(`versions/${version}/${section}/application-name-start`);

  });


  // SAVE APPLICATION NAME AND CREATE DRAFT

  router.post(`/versions/${version}/${section}/application-name-start-router`, function (req, res) {

    req.session.data['errorthispage'] = "false";
    req.session.data['errortypeone'] = "false";

    const projectName = req.session.data['low-complexity-project-name-text-input'];

    if (!projectName || projectName.trim() === '') {

      req.session.data['errorthispage'] = "true";
      req.session.data['errortypeone'] = "true";

      res.redirect('application-name-start');

    } else {

      if (req.session.data['camefromcheckanswers'] === 'true') {

        req.session.data['camefromcheckanswers'] = false;

        res.redirect('check-your-answers');

      } else {

        req.session.data['low-complexity-application-status'] = 'draft';
        req.session.data['low-complexity-application-reference'] = '-';

        res.redirect('marine-licence-start-page');

      }

    }

  });
// Proposed works summary router (POST)
router.post('/versions/self-serve/v1/project-details/proposed-works-summary-router', function (req, res) {

  req.session.data['errorthispage'] = "false";
  req.session.data['errortypeone'] = "false";

  const projectBackground = req.session.data['low-complexity-project-background'];

  if (!projectBackground || projectBackground.trim() === '') {

    req.session.data['errorthispage'] = "true";
    req.session.data['errortypeone'] = "true";

    res.redirect('proposed-works-summary');

  } else {

    req.session.data['low-complexity-project-background-completed'] = true;

    if (req.session.data['camefromcheckanswers'] === 'true') {

      req.session.data['camefromcheckanswers'] = false;
      res.redirect('../check-your-answers');

    } else {

      res.redirect('../marine-licence-start-page');

    }
  }
});
  
// Start and end dates router (POST)
router.post('/versions/self-serve/v1/project-details/start-and-end-dates-router', function (req, res) {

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



// Declaration router
router.post('/versions/self-serve/v1/declaration-router', function (req, res) {

  req.session.data['self-serve-declaration-confirmed'] = true;

  res.redirect('/versions/self-serve/v1/payment');

});

};