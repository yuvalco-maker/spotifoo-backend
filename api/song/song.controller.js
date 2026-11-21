import { logger } from '../../services/logger.service.js'
import { songService } from './song.service.js'

// GET /api/song/genre - every genre, for Browse's cards
export async function getGenres(req, res) {
	try {
		res.json(await songService.getGenres())
	} catch (err) {
		logger.error('Failed to get genres', err)
		res.status(400).send({ err: 'Failed to get genres' })
	}
}

// GET /api/song/genre/:id - one genre, for its page's header
export async function getGenre(req, res) {
	try {
		res.json(await songService.getGenreById(req.params.id))
	} catch (err) {
		logger.error('Failed to get genre', err)
		res.status(404).send({ err: 'No such genre' })
	}
}

// GET /api/song?genre=rock&pageIdx=0&pageSize=30 - one page of a genre's songs
export async function getSongs(req, res) {
	try {
		const { genre, pageIdx = 0, pageSize = 30 } = req.query
		res.json(await songService.getGenreSongs(genre, +pageIdx, Math.min(+pageSize, 100)))
	} catch (err) {
		logger.error('Failed to get songs', err)
		res.status(400).send({ err: 'Failed to get songs' })
	}
}
