// production: set MONGO_URL / DB_NAME / SECRET in the hosting service's dashboard (never in code)
export default {
  dbURL: process.env.MONGO_URL,
  dbName: process.env.DB_NAME || 'spotifoo_db',
}
