//
// For guidance on how to create routes see:
// https://prototype-kit.service.gov.uk/docs/create-routes
//

const govukPrototypeKit = require('govuk-prototype-kit')
const router = govukPrototypeKit.requests.setupRouter()

// Add your routes here

// Middleware to automatically restore session state from 'state' query parameter
router.use('*', function(req, res, next) {
    if (req.query.state) {
        try {
            // Decode base64 and parse JSON
            const decodedState = Buffer.from(req.query.state, 'base64').toString();
            const sessionData = JSON.parse(decodedState);
            
            // Clear reject / resubmit journey data so the 'What you need to fix'
            // banner does not linger on the restored application (same keys
            // the sign-in page clears). Also clear the Dawlish and user testing
            // flags, as these links are not part of those scenarios.
            ['resubmit-draft-created', 'resubmit-draft-created-date', 'deleted-plymouth-resubmit',
             'reject-version', 'dawlish-active', 'ut'].forEach(function (key) {
                delete req.session.data[key];
            });

            // With clear=true, start from an empty session (as /index/clear-data
            // does) so nothing from an earlier journey is left behind
            if (req.query.clear === 'true') {
                req.session.data = {};
            }

            // Restore session data
            Object.assign(req.session.data, sessionData);
            
            // Post-restoration processing: ensure batch system is properly initialized
            if (sessionData.siteBatches && Array.isArray(sessionData.siteBatches)) {
                // Rebuild the global sites array from all batches
                const allSites = sessionData.siteBatches.flatMap(batch => batch.sites || []);
                req.session.data['sites'] = allSites;
                
                // Ensure globalSiteCounter is set correctly
                if (allSites.length > 0) {
                    const maxGlobalNumber = Math.max(...allSites.map(site => site.globalNumber || 0));
                    req.session.data['globalSiteCounter'] = maxGlobalNumber;
                }
                
                console.log('✅ Batch system reinitialized with', allSites.length, 'sites');
            }
            
            // Remove the state (and clear) parameters to clean up URL
            if (Object.keys(req.query).every(key => key === 'state' || key === 'clear')) {
                // If state is the only parameter, redirect to clean URL
                const cleanUrl = req.originalUrl.split('?')[0];
                return res.redirect(cleanUrl);
            } else if (req.query.state) {
                // If there are other parameters, redirect without just the state param
                const cleanQuery = Object.keys(req.query)
                    .filter(key => key !== 'state' && key !== 'clear')
                    .map(key => `${key}=${encodeURIComponent(req.query[key])}`)
                    .join('&');
                const cleanUrl = req.originalUrl.split('?')[0] + (cleanQuery ? '?' + cleanQuery : '');
                return res.redirect(cleanUrl);
            }
            
            console.log('✅ Session state restored from URL parameter');
        } catch (error) {
            console.log('❌ Failed to restore session state from URL parameter:', error.message);
        }
    }
    next();
});

// Clear session data and return the user to the testing links page
// (used by usability testing participants so they stay off the /index page)
router.all('/user-testing-links/clear-data', function(req, res) {
    req.session.data = {};
    res.redirect('/user-testing-links');
});

// Clear session data and reload the prototype home page
router.all('/index/clear-data', function(req, res) {
    req.session.data = {};
    res.redirect('/');
});

// Including other routing javascript
// This single line tells this 'routes.js' file to include the routing from the 'templates.js' and other js files
require('./routes/templates.js')(router);

// 26 february 2024
require('./routes/versions/2024-02-26/account.js')(router);
require('./routes/versions/2024-02-26/sites.js')(router);

// 18 March 2024
require('./routes/versions/2024-03-18/account.js')(router);
require('./routes/versions/2024-03-18/sites.js')(router);

// 27 Jan 2025
require('./routes/versions/2025-01-27/check.js')(router);
require('./routes/versions/2025-01-27/exemption.js')(router);

// 17 Feb 2025
require('./routes/versions/2025-02-17/check.js')(router);
require('./routes/versions/2025-02-17/exemption.js')(router);

// 03 Mar 2025
require('./routes/versions/2025-03-03/check.js')(router);
require('./routes/versions/2025-03-03/exemption.js')(router);

// 14 Mar 2025
require('./routes/versions/2025-03-14/check.js')(router);
require('./routes/versions/2025-03-14/exemption.js')(router);

// 4 Apr 2025 - Iteration 4
require('./routes/versions/2025-04-04/check.js')(router);
require('./routes/versions/2025-04-04/exemption.js')(router);

// 8 Apr 2025 - MVP for Private Beta
require('./routes/versions/mvp/check.js')(router);
require('./routes/versions/mvp/exemption.js')(router);

// Multiple Sites Version
require('./routes/versions/multiple-sites/check.js')(router);
require('./routes/versions/multiple-sites/exemption.js')(router);

// Multiple Sites Version V2
require('./routes/versions/multiple-sites-v2/check.js')(router);
require('./routes/versions/multiple-sites-v2/exemption.js')(router);
require('./routes/versions/multiple-sites-v2/exemption-manual-entry.js')(router);
require('./routes/versions/multiple-sites-v2/iat.js')(router);
require('./routes/versions/multiple-sites-v2/iat-improved.js')(router);
require('./iat-lcml/routes.js')(router);
require('./routes/versions/multiple-sites-v2/low-complexity-v1.js')(router);
require('./routes/versions/multiple-sites-v2/low-complexity-v1-site-locations.js')(router);
require('./routes/versions/multiple-sites-v2/low-complexity-v2.js')(router);
require('./routes/versions/multiple-sites-v2/low-complexity-v2-site-locations.js')(router);
require('./routes/versions/multiple-sites-v2/low-complexity-v2-manual-entry.js')(router);
require('./routes/versions/multiple-sites-v2/low-complexity-v2-marine-plan-policies.js')(router);
require('./routes/versions/multiple-sites-v2/low-complexity-v2-marine-plan-policies-v2.js')(router);
require('./routes/versions/multiple-sites-v2/low-complexity-v2-fee-and-invoicing.js')(router);
require('./routes/versions/multiple-sites-v2/low-complexity-v3.js')(router);
require('./routes/versions/multiple-sites-v2/low-complexity-v3-site-locations.js')(router);
require('./routes/versions/multiple-sites-v2/low-complexity-v3-manual-entry.js')(router);
require('./routes/versions/multiple-sites-v2/low-complexity-v3-marine-plan-policies.js')(router);
require('./routes/versions/multiple-sites-v2/low-complexity-v3-marine-plan-policies-v2.js')(router);
require('./routes/versions/multiple-sites-v2/low-complexity-v3-fee-and-invoicing.js')(router);
require('./routes/versions/multiple-sites-v2/low-complexity-v4.js')(router);
require('./routes/versions/multiple-sites-v2/low-complexity-v4-site-locations.js')(router);
require('./routes/versions/multiple-sites-v2/low-complexity-v4-manual-entry.js')(router);
require('./routes/versions/multiple-sites-v2/low-complexity-v4-marine-plan-policies.js')(router);
require('./routes/versions/multiple-sites-v2/low-complexity-v4-marine-plan-policies-v2.js')(router);
require('./routes/versions/multiple-sites-v2/low-complexity-v4-marine-plan-policies-v3.js')(router);
require('./routes/versions/multiple-sites-v2/low-complexity-v4-fee-and-invoicing.js')(router);
require('./routes/versions/multiple-sites-v2/low-complexity-v4-view-details.js')(router);
require('./routes/versions/multiple-sites-v2/low-complexity-v4-consultation-summary.js')(router);
require('./routes/versions/multiple-sites-v2/consultation-v0.js')(router);
require('./routes/versions/multiple-sites-v2/consultation-v1.js')(router);
require('./routes/versions/multiple-sites-v2/consultation-v2.js')(router);
require('./routes/versions/multiple-sites-v2/consultation-v3.js')(router);
require('./routes/versions/multiple-sites-v2/public-register-v1.js')(router);
require('./routes/versions/multiple-sites-v2/sample-plans-v1.js')(router);
require('./routes/versions/multiple-sites-v2/sample-plans-v1-dredging-site-locations.js')(router);
require('./routes/versions/multiple-sites-v2/sample-plans-v1-disposal-site-locations.js')(router);
require('./routes/versions/multiple-sites-v2/sample-plans-v2.js')(router);
require('./routes/versions/multiple-sites-v2/sample-plans-v2-dredging-site-locations.js')(router);
require('./routes/versions/multiple-sites-v2/sample-plans-v2-disposal-site-locations.js')(router);
require('./routes/versions/multiple-sites-v2/sample-plans-v2-new-disposal-site-locations.js')(router);
require('./routes/versions/multiple-sites-v2/sample-plans-v2-new-manual-disposal-site-locations.js')(router);
require('./routes/versions/multiple-sites-v2/entitycheck.js')(router);

// MVP Multi Sites Version
require('./routes/versions/mvp-multi-sites/check.js')(router);
require('./routes/versions/mvp-multi-sites/exemption.js')(router);
require('./routes/versions/mvp-multi-sites/exemption-manual-entry.js')(router);
require('./routes/versions/mvp-multi-sites/iat.js')(router);

// IAT Version
require('./routes/versions/iat/check.js')(router);
require('./routes/versions/iat/exemption.js')(router);
require('./routes/versions/iat/iat.js')(router);


// Self-serve version 1
require('./routes/versions/self-serve/v1.js')(router);
require('./routes/versions/self-serve/self-serve-entity-check.js')(router);
require('./routes/versions/self-serve/self-serve-site-locations.js')(router);
require('./routes/versions/self-serve/self-serve-manual-entry.js')(router);
// viewing session data
// When the user goes to 'prototype-admin/view-data' this collects all the session data
// Then it opens 'prototypetools/view-data' and passes the session data into that page to be displayed.
router.get('*/prototype-admin/view-data', function(req, res){

    // Generate base64 encoded state parameter
    const sessionData = JSON.stringify(req.session.data);
    const encodedState = Buffer.from(sessionData).toString('base64');
    querystring = 'state=' + encodedState;

    res.render('prototypetools/view-data', { data: JSON.stringify( req.session, null, 2), querystring: querystring } );
})



// Saving the session data to the clipboard using another page.
// When a user goes to 'prototype-admin/update-session-data' the page collects all the session data.
// Then redirects to a new page 'prototypetools/copy-url-to-clipboard' which copies the data to the clipboard.
//  The user can then share the state by sending someone the copied URL.
router.get('*/prototype-admin/update-session-data', function(req, res){

    // Generate base64 encoded state parameter
    const sessionData = JSON.stringify(req.session.data);
    const encodedState = Buffer.from(sessionData).toString('base64');
    const querystringtemp = 'state=' + encodedState;

    req.session.data['theoutputquerystring'] = "";
    req.session.data['theoutputquerystring'] = "?" + querystringtemp;

    res.redirect('../prototypetools/copy-url-to-clipboard');
})

