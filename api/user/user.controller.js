import { authService } from '../auth/auth.service.js'
import {userService} from './user.service.js'
import {logger} from '../../services/logger.service.js'

export async function getUser(req, res) {
    try {
        const user = await userService.getById(req.params.id)
        res.send(user)
    } catch (err) {
        logger.error('Failed to get user', err)
        res.status(400).send({ err: 'Failed to get user' })
    }
}

// PUT /api/user/:id - your own profile only
export async function updateUser(req, res) {
    try {
        const { loggedinUser } = req
        if (loggedinUser._id !== req.params.id) return res.status(403).send({ err: 'Not your profile' })

        const savedUser = await userService.update({ ...req.body, _id: req.params.id })
        // the login cookie holds the name too - refresh it
        if (loggedinUser._id === req.params.id) {
            res.cookie('loginToken', authService.getLoginToken(savedUser), { sameSite: 'None', secure: true })
        }
        res.send(savedUser)
    } catch (err) {
        logger.error('Failed to update user', err)
        res.status(400).send({ err: 'Failed to update user' })
    }
}
