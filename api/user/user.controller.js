import { authService } from '../auth/auth.service.js'
import {userService} from './user.service.js'
import {logger} from '../../services/logger.service.js'
import {socketService} from '../../services/socket.service.js'

export async function getUser(req, res) {
    try {
        const user = await userService.getById(req.params.id)
        res.send(user)
    } catch (err) {
        logger.error('Failed to get user', err)
        res.status(400).send({ err: 'Failed to get user' })
    }
}

export async function getUsers(req, res) {
    try {
        const filterBy = {
            txt: req.query?.txt || '',
            minBalance: +req.query?.minBalance || 0
        }
        const users = await userService.query(filterBy)
        res.send(users)
    } catch (err) {
        logger.error('Failed to get users', err)
        res.status(400).send({ err: 'Failed to get users' })
    }
}

export async function deleteUser(req, res) {
    try {
        await userService.remove(req.params.id)
        res.send({ msg: 'Deleted successfully' })
    } catch (err) {
        logger.error('Failed to delete user', err)
        res.status(400).send({ err: 'Failed to delete user' })
    }
}

// PUT /api/user/:id - your profile (name, photo). only yourself (or an admin)
export async function updateUser(req, res) {
    try {
        const { loggedinUser } = req
        if (loggedinUser._id !== req.params.id && !loggedinUser.isAdmin) return res.status(403).send({ err: 'Not your profile' })

        const savedUser = await userService.update({ ...req.body, _id: req.params.id })
        // the login cookie holds the name too - a new one, so what's created from now on gets the new name
        if (loggedinUser._id === req.params.id) {
            res.cookie('loginToken', authService.getLoginToken(savedUser), { sameSite: 'None', secure: true })
        }
        res.send(savedUser)
    } catch (err) {
        logger.error('Failed to update user', err)
        res.status(400).send({ err: 'Failed to update user' })
    }
}
