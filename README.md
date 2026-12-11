# The Burlington Dentist

The website, Sleep & Jaw Check-In, Vite React staff portal and Convex functions share this repository. GitHub Pages serves the static build from `gh-pages`. The public and staff apps use the dedicated `re-image-business-solutions/dr-brenner` Convex project.

Use Node 22 or newer and Python 3. Run `npm ci && npm run build && npm run preview`. Open the homepage, `/check-in/` or `/admin/`. To build against development, export the development deployment's public `VITE_CONVEX_URL` before building. The default frontend target is production.

Use `npx convex dev --once` for development and `npx convex deploy` for production backend changes. Run `npm run deploy:pages` to publish the static applications together under `/burlington-dentist/`. Commit source to main separately. The Pages script publishes only the built files.

## Staff access and callback intake

Convex Auth uses deployment-specific JWT_PRIVATE_KEY and JWKS. STAFF_EMAIL is the lowercase office login. Initial password provisioning uses a temporary high-entropy PROVISION_KEY for the password provider’s signUp flow. Remove that key immediately after account creation. Staff sign in using the mobile menu or the admin URL. Every inbox read and status write checks the staff identity.

Visitors can build and print their brief privately. With INTAKE_ENABLED unset or false, the brief links to the office phone and the server rejects callback submissions. Enable intake in production after confirming the practice’s Convex BAA and staff access. Use fictional records on development. Submitted briefs appear in the staff inbox with the callback window and a New, Contacted or Closed status.
