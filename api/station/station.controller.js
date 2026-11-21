import { logger } from '../../services/logger.service.js'
import { stationService } from './station.service.js'
import { socketService } from '../../services/socket.service.js'

// live updates (sockets): who should hear about a change to a playlist
function _notify(req, rooms, type, data) {
	socketService.emitToRooms({ rooms, type, data, excludeSocketId: req.get('x-socket-id') })
}

export async function getStations(req, res) {
	try {
		const filterBy = {
			txt: req.query.txt || '',
			tag: req.query.tag || '',
            sortField: req.query.sortField || '',
            sortDir: req.query.sortDir || 1,
			pageIdx: req.query.pageIdx,
		}
		// ?inLibrary=true - Your Library: only for a logged-in user, and only theirs
		if (req.query.inLibrary === 'true') {
			if (!req.loggedinUser) return res.json([])
			filterBy.libraryOf = req.loggedinUser._id
		}
		const stations = await stationService.query(filterBy)
		res.json(stations)
	} catch (err) {
		logger.error('Failed to get stations', err)
		res.status(400).send({ err: 'Failed to get stations' })
	}
}

// GET /api/station/liked - the logged-in user's Liked Songs
export async function getLikedStation(req, res) {
	try {
		const station = await stationService.getLikedStation(req.loggedinUser._id)
		res.json(station)
	} catch (err) {
		logger.error('Failed to get liked songs', err)
		res.status(404).send({ err: 'No Liked Songs' })
	}
}

export async function getStationById(req, res) {
	try {
		const stationId = req.params.id
		const station = await stationService.getById(stationId)
		res.json(station)
	} catch (err) {
		logger.error('Failed to get station', err)
		res.status(400).send({ err: 'Failed to get station' })
	}
}

// POST /api/station - a new empty "My Playlist #N" for the logged-in user
export async function addStation(req, res) {
	try {
		const addedStation = await stationService.create(req.loggedinUser)
		_notify(req, ['user:' + req.loggedinUser._id], 'library-changed')   // the user's other tabs
		res.json(addedStation)
	} catch (err) {
		logger.error('Failed to add station', err)
		res.status(400).send({ err: 'Failed to add station' })
	}
}

// PUT /api/station/:id - the owner saves their playlist (the service checks it's theirs)
export async function updateStation(req, res) {
	try {
		const station = { ...req.body, _id: req.params.id }
		const updatedStation = await stationService.update(station, req.loggedinUser)
		// whoever's looking at it + the owner's other tabs (their library, their Liked Songs)
		_notify(req, ['station:' + req.params.id, 'user:' + updatedStation.createdBy._id], 'station-updated', updatedStation)
		res.json(updatedStation)
	} catch (err) {
		logger.error('Failed to update station', err)
		res.status(403).send({ err: 'Failed to update station' })
	}
}

// POST /api/station/:id/library - add to / remove from Your Library
export async function toggleStationInLibrary(req, res) {
	try {
		const station = await stationService.toggleInLibrary(req.params.id, req.loggedinUser)
		_notify(req, ['user:' + req.loggedinUser._id], 'library-changed')
		res.json(station)
	} catch (err) {
		logger.error('Failed to toggle station in library', err)
		res.status(400).send({ err: 'Failed to update Your Library' })
	}
}

// POST /api/station/:id/played - "recently played"
export async function markStationPlayed(req, res) {
	try {
		const playedAt = await stationService.markPlayed(req.params.id)
		res.json({ playedAt })
	} catch (err) {
		logger.error('Failed to mark station played', err)
		res.status(400).send({ err: 'Failed to mark station played' })
	}
}

// GET /api/station/with-song/:youtubeId - ids of the user's playlists that have this song
export async function getStationIdsWithSong(req, res) {
	try {
		const ids = await stationService.getStationIdsWithSong(req.params.youtubeId, req.loggedinUser._id)
		res.json(ids)
	} catch (err) {
		logger.error('Failed to get stations with song', err)
		res.status(400).send({ err: 'Failed to get stations with song' })
	}
}

export async function removeStation(req, res) {
	try {
		const stationId = req.params.id
		const station = await stationService.getById(stationId)   // before it's gone: who had it in their library
		const removedId = await stationService.remove(stationId)

		const rooms = ['station:' + stationId, 'user:' + station.createdBy._id, ...station.likedByUsers.map(user => 'user:' + user._id)]
		_notify(req, rooms, 'station-removed', { stationId })

		res.send(removedId)
	} catch (err) {
		logger.error('Failed to remove station', err)
		res.status(400).send({ err: 'Failed to remove station' })
	}
}

export async function addStationMsg(req, res) {
	const { loggedinUser } = req

	try {
		const stationId = req.params.id
		const msg = {
			txt: req.body.txt,
			by: loggedinUser,
		}
		const savedMsg = await stationService.addStationMsg(stationId, msg)
		res.json(savedMsg)
	} catch (err) {
		logger.error('Failed to add station msg', err)
		res.status(400).send({ err: 'Failed to add station msg' })
	}
}

export async function removeStationMsg(req, res) {
	try {
		const { id: stationId, msgId } = req.params

		const removedId = await stationService.removeStationMsg(stationId, msgId)
		res.send(removedId)
	} catch (err) {
		logger.error('Failed to remove station msg', err)
		res.status(400).send({ err: 'Failed to remove station msg' })
	}
}
