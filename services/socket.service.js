import {logger} from './logger.service.js'
import {Server} from 'socket.io'

var gIo = null

export function setupSocketAPI(http) {
    gIo = new Server(http, {
        cors: {
            origin: '*',
        }
    })
    gIo.on('connection', socket => {
        logger.info(`New connected socket [id: ${socket.id}]`)
        socket.on('disconnect', socket => {
            logger.info(`Socket disconnected [id: ${socket.id}]`)
        })
        // a logged-in user's room - all of their tabs
        socket.on('set-user-socket', userId => {
            logger.info(`Setting socket.userId = ${userId} for socket [id: ${socket.id}]`)
            if (socket.userId) socket.leave('user:' + socket.userId)
            socket.userId = userId
            socket.join('user:' + userId)
        })
        socket.on('unset-user-socket', () => {
            logger.info(`Removing socket.userId for socket [id: ${socket.id}]`)
            if (socket.userId) socket.leave('user:' + socket.userId)
            delete socket.userId
        })

        // the open playlist's room (one at a time)
        socket.on('station-watch', stationId => {
            if (socket.myStationId === stationId) return
            if (socket.myStationId) socket.leave('station:' + socket.myStationId)
            socket.join('station:' + stationId)
            socket.myStationId = stationId
        })
        socket.on('station-unwatch', () => {
            if (socket.myStationId) socket.leave('station:' + socket.myStationId)
            delete socket.myStationId
        })

    })
}

// emit to rooms, skipping the tab that made the change (it already has the data)
function emitToRooms({ rooms, type, data, excludeSocketId }) {
    if (!gIo || !rooms.length) return
    let target = gIo.to(rooms)
    if (excludeSocketId) target = target.except(excludeSocketId)
    target.emit(type, data)
}


export const socketService = {
    setupSocketAPI,
    emitToRooms,
}
