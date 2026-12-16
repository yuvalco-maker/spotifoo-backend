import { logger } from '../../services/logger.service.js'

// YouTube Data API v3, called from the server: the key stays here (YT_API_KEY in .env / the host's env vars)
// and never reaches the browser. the frontend asks /api/youtube and gets songs in our format back
const BASE_URL = 'https://www.googleapis.com/youtube/v3'
const MAX_RESULTS = 10

// a search costs 100 of the 10,000 daily quota units - the same text again (by anyone) is answered from here.
// in memory: emptied when the server restarts, which is fine
const gSearchCache = new Map()   // 'midlife crisis' -> [songs]
const gSongCache = new Map()     // youtubeId -> song

export const youtubeService = {
    search,
    getById,
}

// text -> songs ({ id, title, youtubeId, imgUrl, url, duration }): /search (ids, titles, covers) -> /videos (durations)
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

// one song by its YouTube id - the song page opened by a link / refresh. /videos: 1 quota unit
async function getById(youtubeId) {
    if (gSongCache.has(youtubeId)) return gSongCache.get(youtubeId)
    const [item] = await _fetchYouTube('videos', { part: 'snippet,contentDetails', id: youtubeId })
    if (!item) return null
    const song = _toSong(item.id, item.snippet, _parseDuration(item.contentDetails.duration))
    gSongCache.set(youtubeId, song)
    return song
}

// { [videoId]: seconds } - up to 50 ids in one call (1 unit)
async function _getDurations(videoIds) {
    if (!videoIds.length) return {}
    const items = await _fetchYouTube('videos', { part: 'contentDetails', id: videoIds.join(',') })
    return Object.fromEntries(items.map(item => [item.id, _parseDuration(item.contentDetails.duration)]))
}

// one YouTube API call -> its items. the daily quota running out becomes Error('quotaExceeded') (the route answers 429)
async function _fetchYouTube(endpoint, params) {
    if (!process.env.YT_API_KEY) throw Object.assign(new Error('YouTube request failed'), { reason: 'YT_API_KEY is not set on the server' })
    const url = `${BASE_URL}/${endpoint}?` + new URLSearchParams({ ...params, key: process.env.YT_API_KEY })
    const res = await fetch(url)
    const data = await res.json()
    if (!res.ok) {
        const reason = data.error?.errors?.[0]?.reason
        logger.error(`YouTube /${endpoint} failed:`, reason, data.error?.message)   // Google's explanation
        // reason: Google's short code (API_KEY_INVALID, quotaExceeded...) - no secrets in it, so the route passes it on
        throw Object.assign(new Error(reason === 'quotaExceeded' ? 'quotaExceeded' : 'YouTube request failed'), { reason })
    }
    return data.items
}

// YouTube's ISO 8601 duration -> seconds: 'PT4M21S' -> 261, 'PT1H2M' -> 3720, 'PT45S' -> 45
// one character at a time: digits are collected until a letter says what they were (H / M / S)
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

// a video -> a song like the ones in our playlists (data/station.seed.js)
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

// the API sends titles HTML-escaped ("Guns N&#39; Roses") - back to plain text
function _decodeHtml(txt) {
    return txt
        .replace(/&#(\d+);/g, (match, code) => String.fromCharCode(code))
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&')
}
