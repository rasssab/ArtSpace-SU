# Verification results

## Automated integration tests
Command: npm test. Results: 5 test groups passed, 0 failed. Actual in-memory PGlite database, Express API and Fetch. Covered registration, JWT, invalid credentials, duplicate email, gallery validation, private visibility, gallery CRUD, owner authorization, image validation, artwork upload/update/delete, six-artwork limit, favorite uniqueness, cascade delete, 404.

## Browser smoke test
Chromium, with the real Express application and seeded PGlite database:
- Explore: all three sample exhibitions displayed.
- Three.js gallery: actual WebGL 3D mode confirmed; art selection via Next and return to Room view tested.
- Demo sign-in, favorite and remove favorite, create draft exhibition, upload JPG, update artwork title, publish exhibition, delete artwork, delete gallery, search, reset filter.
- Mobile viewport: no horizontal overflow.
- Actual explore, 3D tour and curator studio screenshots captured.

All tested workflows passed. The separate PostgreSQL-server adapter and public deployment are supported/planned but are not verified in this environment.
