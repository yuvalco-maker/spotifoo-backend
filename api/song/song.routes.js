import express from 'express'
import { log } from '../../middlewares/logger.middleware.js'
import { getGenres, getGenre, getSongs } from './song.controller.js'

// read-only, no login needed
const router = express.Router()

router.get('/genre', log, getGenres)
router.get('/genre/:id', log, getGenre)
router.get('/', log, getSongs)

export const songRoutes = router
