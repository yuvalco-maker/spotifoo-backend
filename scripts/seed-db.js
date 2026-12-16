// npm run seed - REPLACES the station, song and genre collections (users are untouched)
import '../config/load-env.js'
import { MongoClient } from 'mongodb'
import { config } from '../config/index.js'
import { catalog, GENRE_COLORS, getSeedStations } from '../data/station.seed.js'

const client = await MongoClient.connect(config.dbURL)
const db = client.db(config.dbName)

try {
    // a genre's _id is its URL id ('rock')
    const genres = catalog.genres.map(({ id, name }, order) => ({ _id: id, name, color: GENRE_COLORS[id] || '#535353', order }))
    await _refill('genre', genres)

    const songs = catalog.songs.map(({ youtubeId, title, duration, imgUrl, genres }) => ({ youtubeId, title, duration, imgUrl, genres }))
    await _refill('song', songs)
    await db.collection('song').createIndex({ youtubeId: 1 }, { unique: true })
    await db.collection('song').createIndex({ genres: 1 })

    // no Liked Songs here - every user gets their own at signup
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
