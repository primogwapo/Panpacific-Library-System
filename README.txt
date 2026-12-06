PANPACIFIC UNIVERSITY LIBRARY - Vercel version
==============================================
public/          the website (HTML, CSS, JS)           api/[...path].js   the backend (one serverless function)
The JSON database (same structure as the old db.json) is stored in Upstash Redis; images are stored there too.

DEPLOY
 1. Push this folder to a GitHub repository.
 2. Vercel > Add New > Project > import the repo. Framework Preset: "Other". Leave build/output settings empty. Deploy.
 3. In the project: Storage (or Marketplace) > Upstash for Redis > Create > Connect to this project (all environments).
    This adds the REDIS/KV environment variables automatically (the code accepts either name set).
 4. Optional: add an environment variable SESSION_SECRET (any long random text).
 5. Redeploy (Deployments > ... > Redeploy), then open the site.
 First visit creates the sample data. LOGIN: admin@panpacific.edu / admin123  -> change the password right away (gear icon).

TEST LOCALLY
 npm i -g vercel  ->  vercel link  ->  vercel env pull  ->  vercel dev      (then open http://localhost:3000)

ADMIN: "Design" page lets you upload/edit the logo, the login-panel background and the banner; Books page has cover images.
Limits: images max ~500 KB after editing; 3 books per student, 7-day loan.

EMAIL (confirm sign-ups + password reset links)  -- optional, the site works without it
 Option A - Gmail (no domain needed):
   1. Use a Gmail account for the library. Turn on 2-Step Verification, then create an "App password" (Google Account > Security).
   2. Vercel > your project > Settings > Environment Variables, add:
        SMTP_USER = that Gmail address        SMTP_PASS = the 16-character app password (no spaces)
        SITE_URL  = https://your-site.vercel.app   (used inside the email links)
   3. Redeploy.
 Option B - Resend (needs a domain you own): RESEND_API_KEY and MAIL_FROM (an address on your verified domain), plus SITE_URL.
 Without these variables the site keeps working: Forgot password > librarian gives a temporary password (Users page > key button).
 Reset links work 30 minutes and only once; confirmation links work 24 hours; one email per minute per account.
