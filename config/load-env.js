// loads backend/.env into process.env (imported first in server.js).
// no .env on the host - its env vars are set in its dashboard
try {
    process.loadEnvFile()
} catch {
    // no .env file
}
