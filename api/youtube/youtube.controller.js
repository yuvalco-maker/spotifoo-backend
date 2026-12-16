import { logger } from '../../services/logger.service.js'
import { youtubeService } from './youtube.service.js'

// GET /api/youtube/search?q=...
export async function searchSongs(req, res) {
	try {
		res.json(await youtubeService.search(req.query.q || ''))
	} catch (err) {
		_sendError(res, err, 'Failed to search')
	}
}

// GET /api/youtube/video/:id
export async function getSong(req, res) {
	try {
		const song = await youtubeService.getById(req.params.id)
		if (!song) return res.status(404).send({ err: 'Song not found' })
		res.json(song)
	} catch (err) {
		_sendError(res, err, 'Failed to get song')
	}
}

// 429 = YouTube's daily quota is used up
function _sendError(res, err, msg) {
	logger.error(msg, err)
	if (err.message === 'quotaExceeded') return res.status(429).send({ err: 'quotaExceeded' })
	res.status(502).send({ err: msg, reason: err.reason })
}
