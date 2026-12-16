import { logger } from '../../services/logger.service.js'
import { stationService } from './station.service.js'
import { socketService } from '../../services/socket.service.js'

// socket update to these rooms, skipping the tab that sent the request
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
		// ?inLibrary=true - the logged-in user's library only
		if (req.query.inLibrary === 'true') {
			if (!req.loggedinUser) return res.json([])
			filterBy.libraryOf = req.loggedinUser._id
		}
		const stations = await stationService.query(filterBy, req.loggedinUser?._id)
		res.json(stations)
	} catch (err) {
		logger.error('Failed to get stations', err)
		res.status(400).send({ err: 'Failed to get stations' })
	}
}

// GET /api/station/liked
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

// POST /api/station - a new empty playlist
export async function addStation(req, res) {
	try {
		const addedStation = await stationService.create(req.loggedinUser)
		_notify(req, ['user:' + req.loggedinUser._id], 'library-changed')
		res.json(addedStation)
	} catch (err) {
		logger.error('Failed to add station', err)
		res.status(400).send({ err: 'Failed to add station' })
	}
}

// PUT /api/station/:id - owner only (checked in the service)
export async function updateStation(req, res) {
	try {
		const station = { ...req.body, _id: req.params.id }
		const updatedStation = await stationService.update(station, req.loggedinUser)
		// viewers of this playlist + the owner's other tabs
		_notify(req, ['station:' + req.params.id, 'user:' + updatedStation.createdBy._id], 'station-updated', updatedStation)
		res.json(updatedStation)
	} catch (err) {
		logger.error('Failed to update station', err)
		res.status(403).send({ err: 'Failed to update station' })
	}
}

// POST /api/station/:id/library - save / unsave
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

// POST /api/station/:id/played
export async function markStationPlayed(req, res) {
	try {
		const playedAt = await stationService.markPlayed(req.params.id, req.loggedinUser?._id)
		res.json({ playedAt })
	} catch (err) {
		logger.error('Failed to mark station played', err)
		res.status(400).send({ err: 'Failed to mark station played' })
	}
}

// GET /api/station/with-song/:youtubeId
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
		const station = await stationService.getById(stationId)   // first - to know who to notify
		const removedId = await stationService.remove(stationId)

		const rooms = ['station:' + stationId, 'user:' + station.createdBy._id, ...station.likedByUsers.map(user => 'user:' + user._id)]
		_notify(req, rooms, 'station-removed', { stationId })

		res.send(removedId)
	} catch (err) {
		logger.error('Failed to remove station', err)
		res.status(400).send({ err: 'Failed to remove station' })
	}
}
