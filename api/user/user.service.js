import {dbService} from '../../services/db.service.js'
import {logger} from '../../services/logger.service.js'
import { ObjectId } from 'mongodb'

export const userService = {
	add,
	getById,
	update,
	getByUsername,
}

async function getById(userId) {
    try {
        var criteria = { _id: ObjectId.createFromHexString(userId) }

        const collection = await dbService.getCollection('user')
        const user = await collection.findOne(criteria)
        delete user.password
        return user
    } catch (err) {
        logger.error(`while finding user by id: ${userId}`, err)
        throw err
    }
}

async function getByUsername(username) {
	try {
		const collection = await dbService.getCollection('user')
		const user = await collection.findOne({ username })
		return user
	} catch (err) {
		logger.error(`while finding user by username: ${username}`, err)
		throw err
	}
}

async function update(user) {
    try {
        // profile fields only - never username / password
        const fieldsToSave = {}
        if (user.fullname) fieldsToSave.fullname = user.fullname
        if ('imgUrl' in user) fieldsToSave.imgUrl = user.imgUrl

        const _id = ObjectId.createFromHexString(user._id)
        const collection = await dbService.getCollection('user')
        const savedUser = await collection.findOneAndUpdate({ _id }, { $set: fieldsToSave }, { returnDocument: 'after' })
        delete savedUser.password

        // the new name shows on their playlists too
        if (fieldsToSave.fullname) {
            const stations = await dbService.getCollection('station')
            await stations.updateMany({ 'createdBy._id': user._id }, { $set: { 'createdBy.fullname': fieldsToSave.fullname } })
        }
        return savedUser
    } catch (err) {
        logger.error(`cannot update user ${user._id}`, err)
        throw err
    }
}

async function add(user) {
	try {
		const userToAdd = {
			username: user.username,
			password: user.password,
			fullname: user.fullname,
			imgUrl: user.imgUrl,
			likedStationIds: [],
			likedSongIds: [],
		}
		const collection = await dbService.getCollection('user')
		await collection.insertOne(userToAdd)
		return userToAdd
	} catch (err) {
		logger.error('cannot add user', err)
		throw err
	}
}