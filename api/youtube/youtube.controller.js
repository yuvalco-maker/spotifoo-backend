import { logger } from '../../services/logger.service.js'
import { youtubeService } from './youtube.service.js'

// GET /api/youtube/search?q=... - songs for the header search / the song page / a playlist's search
export async function searchSongs(req, res) {
	try {
		res.json(await youtubeService.search(req.query.q || ''))
	} catch (err) {
		_sendError(res, err, 'Failed to search')
	}
}

// GET /api/youtube/video/:id - one song (the song page opened by a link)
export async function getSong(req, res) {
	try {
		const song = await youtubeService.getById(req.params.id)
		if (!song) return res.status(404).send({ err: 'Song not found' })
		res.json(song)
	} catch (err) {
		_sendError(res, err, 'Failed to get song')
	}
}

// the daily quota ran out: 429 + quotaExceeded - the frontend shows "Search limit reached"
function _sendError(res, err, msg) {
	logger.error(msg, err)
	if (err.message === 'quotaExceeded') return res.status(429).send({ err: 'quotaExceeded' })
	res.status(502).send({ err: msg, reason: err.reason })   // e.g. API_KEY_INVALID - says what to fix
}
