// production: the values come from the host's env vars
export default {
  dbURL: process.env.MONGO_URL,
  dbName: process.env.DB_NAME || 'spotifoo_db',
}
