import { logger } from '../../services/logger.service.js'
import { dbService } from '../../services/db.service.js'

// the song catalog (Browse) - the genre and song collections (filled by npm run seed)
export const songService = {
	getGenres,
	getGenreById,
	getGenreSongs,
}

// [{ id, name, color, imgUrl, songCount }] in Browse's order - imgUrl: the genre's first song's picture, for its card
async function getGenres() {
	try {
		const collection = await dbService.getCollection('genre')
		const genres = await collection.find().sort({ order: 1 }).toArray()
		return Promise.all(genres.map(_toGenre))
	} catch (err) {
		logger.error('cannot get genres', err)
		throw err
	}
}

async function getGenreById(genreId) {
	try {
		const collection = await dbService.getCollection('genre')
		const genre = await collection.findOne({ _id: genreId })
		if (!genre) throw new Error(`No genre ${genreId}`)
		return _toGenre(genre)
	} catch (err) {
		logger.error(`cannot get genre ${genreId}`, err)
		throw err
	}
}

// one page of a genre's songs: { songs, total, hasMore }
async function getGenreSongs(genreId, pageIdx = 0, pageSize = 30) {
	try {
		const collection = await dbService.getCollection('song')
		const criteria = { genres: genreId }
		const total = await collection.countDocuments(criteria)
		const songs = await collection.find(criteria).skip(pageIdx * pageSize).limit(pageSize).toArray()
		return { songs: songs.map(_toSong), total, hasMore: (pageIdx + 1) * pageSize < total }
	} catch (err) {
		logger.error(`cannot get songs of genre ${genreId}`, err)
		throw err
	}
}

async function _toGenre({ _id, name, color }) {
	const songs = await dbService.getCollection('song')
	const [firstSong] = await songs.find({ genres: _id }).limit(1).toArray()
	return { id: _id, name, color, imgUrl: firstSong?.imgUrl, songCount: await songs.countDocuments({ genres: _id }) }
}

// a catalog song -> a song like the ones in playlists (the YouTube id is unique in the catalog, so it's the id too)
function _toSong({ youtubeId, title, duration, imgUrl }) {
	return { id: youtubeId, youtubeId, title, duration, imgUrl, url: `https://www.youtube.com/watch?v=${youtubeId}` }
}
