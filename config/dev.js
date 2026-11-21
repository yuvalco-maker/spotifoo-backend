// development: everything from backend/.env (see config/load-env.js)
export default {
  dbURL: process.env.MONGO_URL,
  dbName: process.env.DB_NAME || 'spotifoo_db',
}
