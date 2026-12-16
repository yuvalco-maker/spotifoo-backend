import express from 'express'
import { log } from '../../middlewares/logger.middleware.js'
import { searchSongs, getSong } from './youtube.controller.js'

// YouTube search, through the server (the API key stays here). anyone - logged in or not
const router = express.Router()

router.get('/search', log, searchSongs)
router.get('/video/:id', log, getSong)

export const youtubeRoutes = router
