import express from 'express'

import { requireAuth, optionalAuth } from '../../middlewares/requireAuth.middleware.js'
import { log } from '../../middlewares/logger.middleware.js'

import { getStations, getLikedStation, getStationIdsWithSong, toggleStationInLibrary, markStationPlayed, getStationById, addStation, updateStation, removeStation } from './station.controller.js'

const router = express.Router()


router.get('/', log, optionalAuth, getStations)
router.get('/liked', log, requireAuth, getLikedStation)   // before '/:id'
router.get('/with-song/:youtubeId', log, requireAuth, getStationIdsWithSong)
router.get('/:id', log, getStationById)
router.post('/:id/library', log, requireAuth, toggleStationInLibrary)
router.post('/:id/played', log, optionalAuth, markStationPlayed)
router.post('/', log, requireAuth, addStation)
router.put('/:id', requireAuth, updateStation)
router.delete('/:id', requireAuth, removeStation)


export const stationRoutes = router
