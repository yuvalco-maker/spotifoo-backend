import { ObjectId } from 'mongodb'

import { logger } from '../../services/logger.service.js'
import { dbService } from '../../services/db.service.js'
import { asyncLocalStorage } from '../../services/als.service.js'

const PAGE_SIZE = 3

export const stationService = {
	remove,
	query,
	getById,
	add,
	update,
	getLikedStation,
	addLikedStation,
	create,
	toggleInLibrary,
	markPlayed,
	getStationIdsWithSong,
}

// what the owner may change with PUT
const EDITABLE_FIELDS = ['name', 'description', 'imgUrl', 'hasCustomImg', 'songs', 'tags']
const PLACEHOLDER_IMG = '/img/playlist-placeholder.svg'

// the list, without songs. playedAt = when the logged-in user last played it (0 = never / logged out)
async function query(filterBy = { txt: '' }, userId = null) {
	try {
		const criteria = _buildCriteria(filterBy)
		const sort = _buildSort(filterBy)

		const collection = await dbService.getCollection('station')
		var stationCursor = await collection.find(criteria, { sort, projection: { songs: 0, playedAt: 0 } })

		if (filterBy.pageIdx !== undefined) {
			stationCursor.skip(filterBy.pageIdx * PAGE_SIZE).limit(PAGE_SIZE)
		}

		const stations = await stationCursor.toArray()
		const playedMap = await _getPlayedMap(userId)
		return stations.map(station => ({ ...station, playedAt: playedMap[station._id.toString()] || 0 }))
	} catch (err) {
		logger.error('cannot find stations', err)
		throw err
	}
}

async function getLikedStation(userId) {
	try {
		const collection = await dbService.getCollection('station')
		const station = await collection.findOne({ isLikedSongs: true, 'createdBy._id': userId })
		if (!station) throw new Error(`No Liked Songs for user ${userId}`)
		return station
	} catch (err) {
		logger.error(`while finding liked songs of ${userId}`, err)
		throw err
	}
}

// a new empty "My Playlist #N" (N counts this user's playlists)
async function create(loggedinUser) {
	try {
		const collection = await dbService.getCollection('station')
		const mine = await collection
			.find({ 'createdBy._id': loggedinUser._id, name: /^My Playlist #\d+$/ }, { projection: { name: 1 } })
			.toArray()
		const num = Math.max(0, ...mine.map(station => +station.name.match(/\d+$/)[0])) + 1

		const now = Date.now()
		return add({
			name: `My Playlist #${num}`,
			imgUrl: PLACEHOLDER_IMG,
			tags: [],
			createdBy: { _id: loggedinUser._id, fullname: loggedinUser.fullname },
			createdAt: now,
			likedByUsers: [],
			songs: [],
		}).then(async station => {
			// a new playlist starts at the top of its creator's recents
			station.playedAt = await _recordPlayed(loggedinUser._id, station._id.toString())
			return station
		})
	} catch (err) {
		logger.error('cannot create station', err)
		throw err
	}
}

// save / unsave someone else's playlist (likedByUsers)
async function toggleInLibrary(stationId, loggedinUser) {
	try {
		const criteria = { _id: ObjectId.createFromHexString(stationId) }
		const collection = await dbService.getCollection('station')
		const station = await collection.findOne(criteria)
		if (!station) throw new Error(`No station ${stationId}`)
		if (station.createdBy._id === loggedinUser._id) throw new Error('Your own playlist is always in your library')

		const isSaved = station.likedByUsers?.some(user => user._id === loggedinUser._id)
		const change = isSaved
			? { $pull: { likedByUsers: { _id: loggedinUser._id } } }
			: { $push: { likedByUsers: { _id: loggedinUser._id, fullname: loggedinUser.fullname } } }
		return collection.findOneAndUpdate(criteria, change, { returnDocument: 'after' })
	} catch (err) {
		logger.error(`cannot toggle station ${stationId} in library`, err)
		throw err
	}
}

// recently played is per user: kept in the user's recentlyPlayed map. logged out: nothing is kept
async function markPlayed(stationId, userId) {
	try {
		if (!userId) return null
		return await _recordPlayed(userId, stationId)
	} catch (err) {
		logger.error(`cannot mark station ${stationId} played`, err)
		throw err
	}
}

async function _getPlayedMap(userId) {
	if (!userId) return {}
	const users = await dbService.getCollection('user')
	const user = await users.findOne({ _id: ObjectId.createFromHexString(userId) }, { projection: { recentlyPlayed: 1 } })
	return user?.recentlyPlayed || {}
}

async function _recordPlayed(userId, stationId) {
	const playedAt = Date.now()
	const users = await dbService.getCollection('user')
	await users.updateOne({ _id: ObjectId.createFromHexString(userId) }, { $set: { ['recentlyPlayed.' + stationId]: playedAt } })
	return playedAt
}

// ids of the user's playlists (own / saved) that have this song
async function getStationIdsWithSong(youtubeId, userId) {
	try {
		const collection = await dbService.getCollection('station')
		const stations = await collection
			.find({ 'songs.youtubeId': youtubeId, $or: [{ 'createdBy._id': userId }, { 'likedByUsers._id': userId }] }, { projection: { _id: 1 } })
			.toArray()
		return stations.map(station => station._id.toString())
	} catch (err) {
		logger.error(`cannot find stations with song ${youtubeId}`, err)
		throw err
	}
}

async function addLikedStation(miniUser) {
	const now = Date.now()
	return add({
		name: 'Liked Songs',
		isLikedSongs: true,
		imgUrl: '/img/liked-songs.svg',
		tags: [],
		createdBy: miniUser,
		createdAt: now,
		likedByUsers: [],
		songs: [],
	})
}

async function getById(stationId) {
	try {
		if (!ObjectId.isValid(stationId)) throw new Error(`Not a station id: ${stationId}`)
		const criteria = { _id: ObjectId.createFromHexString(stationId) }

		const collection = await dbService.getCollection('station')
		const station = await collection.findOne(criteria)
		if (!station) throw new Error(`No station ${stationId}`)

		return station
	} catch (err) {
		logger.error(`while finding station ${stationId}`, err)
		throw err
	}
}

async function remove(stationId) {
	const { loggedinUser } = asyncLocalStorage.getStore()
	const { _id: ownerId } = loggedinUser

	try {
		const criteria = {
			_id: ObjectId.createFromHexString(stationId),
			isLikedSongs: { $ne: true },
		}
		criteria['createdBy._id'] = ownerId

		const collection = await dbService.getCollection('station')
		const res = await collection.deleteOne(criteria)

		if (res.deletedCount === 0) throw ('Not your station')
		return stationId
	} catch (err) {
		logger.error(`cannot remove station ${stationId}`, err)
		throw err
	}
}

async function add(station) {
	try {
		const collection = await dbService.getCollection('station')
		await collection.insertOne(station)

		return station
	} catch (err) {
		logger.error('cannot insert station', err)
		throw err
	}
}

// owner only, EDITABLE_FIELDS only
async function update(station, loggedinUser) {
	const fieldsToSave = {}
	EDITABLE_FIELDS.forEach(field => {
		if (field in station) fieldsToSave[field] = station[field]
	})

	try {
		const criteria = { _id: ObjectId.createFromHexString(station._id) }
		criteria['createdBy._id'] = loggedinUser._id

		const collection = await dbService.getCollection('station')
		const savedStation = await collection.findOneAndUpdate(criteria, { $set: fieldsToSave }, { returnDocument: 'after' })
		if (!savedStation) throw new Error('Not your station')
		return savedStation
	} catch (err) {
		logger.error(`cannot update station ${station._id}`, err)
		throw err
	}
}

function _buildCriteria(filterBy) {
	const criteria = {}
	if (filterBy.txt) {
		criteria.name = { $regex: filterBy.txt, $options: 'i' }
	}
	// the user's library: their own playlists + the ones they saved
	if (filterBy.libraryOf) {
		criteria.$or = [
			{ 'createdBy._id': filterBy.libraryOf },
			{ 'likedByUsers._id': filterBy.libraryOf },
		]
	}
	// everywhere else: no Liked Songs
	else criteria.isLikedSongs = { $ne: true }
	if (filterBy.tag) {
		criteria.tags = filterBy.tag
	}

	return criteria
}

function _buildSort(filterBy) {
	if (!filterBy.sortField) return {}
	return { [filterBy.sortField]: +filterBy.sortDir || 1 }
}
