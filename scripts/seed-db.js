// fills the database with the seed data: npm run seed  (from backend/)
// EMPTIES the station / song / genre collections first - users are left alone (it never touches the user collection)
import '../config/load-env.js'
import { MongoClient } from 'mongodb'
import { config } from '../config/index.js'
import { catalog, GENRE_COLORS, getSeedStations } from '../data/station.seed.js'

const client = await MongoClient.connect(config.dbURL)
const db = client.db(config.dbName)

try {
    // genres - _id is the genre's id ('rock'), so a genre page's URL is its _id. order = the order on Browse
    const genres = catalog.genres.map(({ id, name }, order) => ({ _id: id, name, color: GENRE_COLORS[id] || '#535353', order }))
    await _refill('genre', genres)

    // the song catalog (Browse) - one document per song, found by its YouTube id
    const songs = catalog.songs.map(({ youtubeId, title, duration, imgUrl, genres }) => ({ youtubeId, title, duration, imgUrl, genres }))
    await _refill('song', songs)
    await db.collection('song').createIndex({ youtubeId: 1 }, { unique: true })
    await db.collection('song').createIndex({ genres: 1 })

    // the 25 playlists. Liked Songs isn't here - every user gets their own at signup
    await _refill('station', getSeedStations())
    await db.collection('station').createIndex({ 'createdBy._id': 1 })
    await db.collection('station').createIndex({ 'likedByUsers._id': 1 })

    console.log(`\nseeded ${config.dbName}`)
} finally {
    await client.close()
}

async function _refill(collectionName, docs) {
    const collection = db.collection(collectionName)
    await collection.deleteMany({})
    await collection.insertMany(docs)
    console.log(`${collectionName.padEnd(8)} ${docs.length} documents`)
}
