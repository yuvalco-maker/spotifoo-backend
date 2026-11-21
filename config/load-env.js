// reads backend/.env into process.env (Node's own - no package needed).
// server.js imports this FIRST: imports run in order, so the values are there before config/ reads them.
// no .env (e.g. on the hosting server, where the values are set in its dashboard) - nothing to load, that's fine
try {
    process.loadEnvFile()
} catch {
    // no .env file
}
