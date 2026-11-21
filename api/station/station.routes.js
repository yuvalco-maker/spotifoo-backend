import express from 'express'

import { requireAuth, optionalAuth } from '../../middlewares/requireAuth.middleware.js'
import { log } from '../../middlewares/logger.middleware.js'

import { getStations, getLikedStation, getStationIdsWithSong, toggleStationInLibrary, markStationPlayed, getStationById, addStation, updateStation, removeStation, addStationMsg, removeStationMsg } from './station.controller.js'

const router = express.Router()

// We can add a middleware for the entire router:
// router.use(requireAuth)

router.get('/', log, optionalAuth, getStations)        // optionalAuth: ?inLibrary=true needs to know who's asking
router.get('/liked', log, requireAuth, getLikedStation)   // before '/:id' - else 'liked' would be read as an id
router.get('/with-song/:youtubeId', log, requireAuth, getStationIdsWithSong)
router.get('/:id', log, getStationById)
router.post('/:id/library', log, requireAuth, toggleStationInLibrary)
router.post('/:id/played', log, markStationPlayed)
router.post('/', log, requireAuth, addStation)
router.put('/:id', requireAuth, updateStation)
router.delete('/:id', requireAuth, removeStation)
// router.delete('/:id', requireAuth, requireAdmin, removeStation)

router.post('/:id/msg', requireAuth, addStationMsg)
router.delete('/:id/msg/:msgId', requireAuth, removeStationMsg)

export const stationRoutes = router
