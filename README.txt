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
