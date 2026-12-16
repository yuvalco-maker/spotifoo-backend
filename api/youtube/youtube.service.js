import { logger } from '../../services/logger.service.js'

// YouTube Data API v3, called from the server - the key (YT_API_KEY) never reaches the browser
const BASE_URL = 'https://www.googleapis.com/youtube/v3'
const MAX_RESULTS = 10

// a search costs 100 of the 10,000 daily quota units - cached in memory, shared by everyone
const gSearchCache = new Map()
const gSongCache = new Map()

export const youtubeService = {
    search,
    getById,
}

// text -> songs: /search, then /videos for the durations
async function search(txt) {
    const searchKey = txt.trim().toLowerCase()
    if (!searchKey) return []
    if (gSearchCache.has(searchKey)) return gSearchCache.get(searchKey)

    const items = await _fetchYouTube('search', {
        part: 'snippet',
        q: searchKey,
        type: 'video',
        videoCategoryId: '10',      // music
        videoEmbeddable: 'true',    // playable in our player
        maxResults: MAX_RESULTS,
    })
    const ids = items.map(item => item.id.videoId)
    const durations = await _getDurations(ids)
    const songs = items.map(item => _toSong(item.id.videoId, item.snippet, durations[item.id.videoId]))

    gSearchCache.set(searchKey, songs)
    return songs
}

// one song by its YouTube id (1 quota unit)
async function getById(youtubeId) {
    if (gSongCache.has(youtubeId)) return gSongCache.get(youtubeId)
    const [item] = await _fetchYouTube('videos', { part: 'snippet,contentDetails', id: youtubeId })
    if (!item) return null
    const song = _toSong(item.id, item.snippet, _parseDuration(item.contentDetails.duration))
    gSongCache.set(youtubeId, song)
    return song
}

async function _getDurations(videoIds) {
    if (!videoIds.length) return {}
    const items = await _fetchYouTube('videos', { part: 'contentDetails', id: videoIds.join(',') })
    return Object.fromEntries(items.map(item => [item.id, _parseDuration(item.contentDetails.duration)]))
}

// throws Error('quotaExceeded') when the daily quota is used up
async function _fetchYouTube(endpoint, params) {
    if (!process.env.YT_API_KEY) throw Object.assign(new Error('YouTube request failed'), { reason: 'YT_API_KEY is not set on the server' })
    const url = `${BASE_URL}/${endpoint}?` + new URLSearchParams({ ...params, key: process.env.YT_API_KEY })
    const res = await fetch(url)
    const data = await res.json()
    if (!res.ok) {
        const reason = data.error?.errors?.[0]?.reason
        logger.error(`YouTube /${endpoint} failed:`, reason, data.error?.message)
        // Google's short error code (API_KEY_INVALID...) - safe to pass on to the client
        throw Object.assign(new Error(reason === 'quotaExceeded' ? 'quotaExceeded' : 'YouTube request failed'), { reason })
    }
    return data.items
}

// ISO 8601 duration -> seconds: 'PT4M21S' -> 261
function _parseDuration(isoDuration) {
    const multipliers = { H: 3600, M: 60, S: 1 }
    let total = 0
    let num = ''
    for (const char of isoDuration) {
        if (char >= '0' && char <= '9') num += char
        else if (multipliers[char]) {
            total += +num * multipliers[char]
            num = ''
        }
    }
    return total
}

function _toSong(youtubeId, snippet, duration) {
    return {
        id: Math.random().toString(36).slice(2, 8),
        youtubeId,
        title: _decodeHtml(snippet.title),
        imgUrl: snippet.thumbnails.medium.url,
        url: `https://www.youtube.com/watch?v=${youtubeId}`,
        duration,
    }
}

// YouTube sends titles HTML-escaped
function _decodeHtml(txt) {
    return txt
        .replace(/&#(\d+);/g, (match, code) => String.fromCharCode(code))
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&')
}
