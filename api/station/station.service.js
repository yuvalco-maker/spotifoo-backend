import { ObjectId } from 'mongodb'

import { logger } from '../../services/logger.service.js'
import { makeId } from '../../services/util.service.js'
import { dbService } from '../../services/db.service.js'
import { asyncLocalStorage } from '../../services/als.service.js'

const PAGE_SIZE = 3

export const stationService = {
	remove,
	query,
	getById,
	add,
	update,
	addStationMsg,
	removeStationMsg,
	getLikedStation,
	addLikedStation,
	create,
	toggleInLibrary,
	markPlayed,
	getStationIdsWithSong,
}

// the fields a playlist's owner may change (PUT) - everything else (createdBy, likedByUsers...) has its own way in
const EDITABLE_FIELDS = ['name', 'description', 'imgUrl', 'hasCustomImg', 'songs', 'tags']
const PLACEHOLDER_IMG = '/img/playlist-placeholder.svg'

// the playlists list (home, library, profile...) - without their songs and msgs, like the frontend's local query:
// the list stays small, a playlist's page gets the full one from getById
async function query(filterBy = { txt: '' }) {
	try {
		const criteria = _buildCriteria(filterBy)
		const sort = _buildSort(filterBy)

		const collection = await dbService.getCollection('station')
		var stationCursor = await collection.find(criteria, { sort, projection: { songs: 0, msgs: 0 } })

		if (filterBy.pageIdx !== undefined) {
			stationCursor.skip(filterBy.pageIdx * PAGE_SIZE).limit(PAGE_SIZE)
		}

		const stations = stationCursor.toArray()
		return stations
	} catch (err) {
		logger.error('cannot find stations', err)
		throw err
	}
}

// the logged-in user's own Liked Songs (made at signup)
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

// "Create playlist": an empty "My Playlist #N" - N counted among this user's own playlists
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
			playedAt: now,
			likedByUsers: [],
			songs: [],
			msgs: [],
		})
	} catch (err) {
		logger.error('cannot create station', err)
		throw err
	}
}

// "Add to / Remove from Your Library" on someone else's playlist - adds / removes the user in its likedByUsers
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

// "recently played" - anyone may play any playlist, so this isn't an owner-only save
async function markPlayed(stationId) {
	try {
		const criteria = { _id: ObjectId.createFromHexString(stationId) }
		const collection = await dbService.getCollection('station')
		const playedAt = Date.now()
		await collection.updateOne(criteria, { $set: { playedAt } })
		return playedAt
	} catch (err) {
		logger.error(`cannot mark station ${stationId} played`, err)
		throw err
	}
}

// "Add to playlist": which of the user's playlists (own / in their library) already have this song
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

// signup: a new user's empty Liked Songs
async function addLikedStation(miniUser) {
	const now = Date.now()
	return add({
		name: 'Liked Songs',
		isLikedSongs: true,
		imgUrl: '/img/liked-songs.svg',
		tags: [],
		createdBy: miniUser,
		createdAt: now,
		playedAt: now,
		likedByUsers: [],
		songs: [],
		msgs: [],
	})
}

// one playlist, with its songs (the playlist page, playing it)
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
	const { _id: ownerId, isAdmin } = loggedinUser

	try {
		const criteria = {
			_id: ObjectId.createFromHexString(stationId),
			isLikedSongs: { $ne: true },   // every user keeps their Liked Songs
		}
		if (!isAdmin) criteria['createdBy._id'] = ownerId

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

// the owner saves their playlist: name, description, cover, songs... (only EDITABLE_FIELDS - never who made it)
async function update(station, loggedinUser) {
	const fieldsToSave = {}
	EDITABLE_FIELDS.forEach(field => {
		if (field in station) fieldsToSave[field] = station[field]
	})

	try {
		const criteria = { _id: ObjectId.createFromHexString(station._id) }
		if (!loggedinUser.isAdmin) criteria['createdBy._id'] = loggedinUser._id   // not yours: nothing matches

		const collection = await dbService.getCollection('station')
		const savedStation = await collection.findOneAndUpdate(criteria, { $set: fieldsToSave }, { returnDocument: 'after' })
		if (!savedStation) throw new Error('Not your station')
		return savedStation
	} catch (err) {
		logger.error(`cannot update station ${station._id}`, err)
		throw err
	}
}

async function addStationMsg(stationId, msg) {
	try {
		const criteria = { _id: ObjectId.createFromHexString(stationId) }
		msg.id = makeId()

		const collection = await dbService.getCollection('station')
		await collection.updateOne(criteria, { $push: { msgs: msg } })

		return msg
	} catch (err) {
		logger.error(`cannot add station msg ${stationId}`, err)
		throw err
	}
}

async function removeStationMsg(stationId, msgId) {
	try {
		const criteria = { _id: ObjectId.createFromHexString(stationId) }

		const collection = await dbService.getCollection('station')
		await collection.updateOne(criteria, { $pull: { msgs: { id: msgId } } })

		return msgId
	} catch (err) {
		logger.error(`cannot remove station msg ${stationId}`, err)
		throw err
	}
}

function _buildCriteria(filterBy) {
	const criteria = {}
	if (filterBy.txt) {
		criteria.name = { $regex: filterBy.txt, $options: 'i' }
	}
	// Your Library: the user's own playlists (Liked Songs too - they made it) + the ones they added
	if (filterBy.libraryOf) {
		criteria.$or = [
			{ 'createdBy._id': filterBy.libraryOf },
			{ 'likedByUsers._id': filterBy.libraryOf },
		]
	}
	// everyone's lists (home, profiles, a genre's playlists) - no one's Liked Songs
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
