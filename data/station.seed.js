import { readFileSync } from 'fs'

// the 25 seed playlists, built from data/seed-songs.json (685 real songs, made by the frontend's scripts/build-seed.mjs).
// the same playlists the frontend's local mode has (frontend-react/src/services/station/station.seed.js)
export const catalog = JSON.parse(readFileSync(new URL('./seed-songs.json', import.meta.url), 'utf8'))

// each genre's card color on Browse
export const GENRE_COLORS = {
    pop: '#8d67ab',
    rock: '#e91429',
    'hip-hop': '#ba5d07',
    dance: '#1e3264',
    rnb: '#dc148c',
    latin: '#e8115b',
    metal: '#503750',
    indie: '#608108',
    jazz: '#477d95',
    '80s': '#e13300',
    '90s': '#148a08',
    israeli: '#0d73ec',
}

// made-up creators (not real users - they can't log in). no photo = the first letter on a gray circle
const miniUsers = [
    { _id: 'u101', fullname: 'Puki Ben David' },
    { _id: 'u102', fullname: 'Muki Levi' },
    { _id: 'u103', fullname: 'Shuki Cohen' },
    { _id: 'u104', fullname: 'Tami Mizrahi' },
    { _id: 'u105', fullname: 'Dani Rosen' },
]

// hand-picked songs a few playlists start with - [youtubeId, title, duration in seconds]
const PICKS = {
    rock: [
        ['Fj1Oe8bOR94', 'Faith No More - Midlife Crisis', 261],
        ['fJ9rUzIMcZQ', 'Queen - Bohemian Rhapsody', 359],
        ['hTWKbfoikeg', 'Nirvana - Smells Like Teen Spirit', 278],
        ['1w7OgIMMRc4', "Guns N' Roses - Sweet Child O' Mine", 303],
    ],
    pop: [
        ['ZbZSe6N_BXs', 'Pharrell Williams - Happy', 241],
        ['JGwWNGJdvx8', 'Ed Sheeran - Shape of You', 263],
        ['YQHsXMglC9A', 'Adele - Hello', 367],
        ['8UVNT4wvIGY', 'Gotye - Somebody That I Used To Know', 244],
    ],
    eighties: [
        ['djV11Xbc914', 'a-ha - Take On Me', 244],
        ['Zi_XLOBDo_Y', 'Michael Jackson - Billie Jean', 296],
        ['FTQbiNvZqaY', 'Toto - Africa', 271],
        ['dQw4w9WgXcQ', 'Rick Astley - Never Gonna Give You Up', 213],
    ],
    party: [
        ['kJQP7kiw5Fk', 'Luis Fonsi - Despacito ft. Daddy Yankee', 282],
        ['9bZkp7q19f0', 'PSY - Gangnam Style', 252],
        ['5NV6Rdv1a3I', 'Daft Punk - Get Lucky', 249],
    ],
    funk: [
        ['4_iC0MyIykM', 'The Meters - Cissy Strut', 186],
        ['mUkfiLjooxs', "The JB's - Pass The Peas", 210],
        ['Gs069dndIYk', 'Earth, Wind & Fire - September', 215],
        ['OPf0YbXqDm0', 'Mark Ronson ft. Bruno Mars - Uptown Funk', 270],
    ],
}

// each playlist: its genres (songs are taken from them in turns), where in each genre's list to start, how many.
// picks go first. tags = the home page's chips
const playlistsData = [
    { name: 'Rock Classics', genres: ['rock'], picks: PICKS.rock, count: 25, tags: ['Rock'] },
    { name: 'Pop Hits', genres: ['pop'], picks: PICKS.pop, count: 25, tags: ['Pop'] },
    { name: '80s Hits', genres: ['80s'], picks: PICKS.eighties, count: 25, tags: ['80s', 'Pop'] },
    { name: 'Party Mix', genres: ['pop', 'latin', 'dance'], picks: PICKS.party, start: 25, count: 25, tags: ['Party', 'Latin', 'Dance/Electronic'] },
    { name: 'Funky Monks', genres: ['rnb'], picks: PICKS.funk, start: 45, count: 15, tags: ['Funk', 'R&B'] },
    { name: 'Hip-Hop Central', genres: ['hip-hop'], count: 25, tags: ['Hip-Hop'] },
    { name: 'Dance Floor', genres: ['dance'], count: 25, tags: ['Dance/Electronic', 'Party'] },
    { name: 'R&B Throwbacks', genres: ['rnb'], count: 25, tags: ['R&B'] },
    { name: 'Latin Heat', genres: ['latin'], count: 25, tags: ['Latin'] },
    { name: 'Metal Essentials', genres: ['metal'], count: 25, tags: ['Metal'] },
    { name: 'Indie Mix', genres: ['indie'], count: 25, tags: ['Indie'] },
    { name: 'Jazz Classics', genres: ['jazz'], count: 22, tags: ['Jazz'] },
    { name: '90s Hits', genres: ['90s'], count: 25, tags: ['90s'] },
    { name: 'Israeli Hits', genres: ['israeli'], count: 25, tags: ['Israeli'] },
    { name: 'Rock Anthems', genres: ['rock'], start: 25, count: 25, tags: ['Rock'] },
    { name: 'Pop Rising', genres: ['pop'], start: 30, count: 25, tags: ['Pop'] },
    { name: 'Fresh Rap', genres: ['hip-hop'], start: 30, count: 25, tags: ['Hip-Hop'] },
    { name: 'Israeli Fresh', genres: ['israeli'], start: 30, count: 25, tags: ['Israeli'] },
    { name: 'Late Night Jazz', genres: ['jazz'], start: 22, count: 22, tags: ['Jazz', 'Chill'] },
    { name: 'Headbangers', genres: ['metal'], start: 30, count: 25, tags: ['Metal', 'Workout'] },
    { name: 'Workout', genres: ['dance', 'hip-hop', 'metal'], start: 10, count: 25, tags: ['Workout'] },
    { name: 'Chill Vibes', genres: ['rnb', 'indie', 'jazz'], start: 5, count: 25, tags: ['Chill'] },
    { name: 'Throwback Party', genres: ['80s', '90s'], start: 25, count: 25, tags: ['80s', '90s', 'Party'] },
    { name: 'Road Trip', genres: ['rock', 'indie', '80s'], start: 10, count: 25, tags: ['Rock', 'Indie'] },
    { name: 'Feel Good', genres: ['pop', 'latin', 'rnb'], start: 10, count: 25, tags: ['Pop', 'Latin'] },
]

const DAY = 24 * 60 * 60 * 1000
const SEED_START = Date.UTC(2026, 8, 1)   // 2026-09-01 - the playlists are "created" a few days apart from here

// the playlists ready to insert (no _id - MongoDB gives each one)
export function getSeedStations() {
    let songIdx = 1001
    return playlistsData.map((playlist, idx) => {
        const createdBy = miniUsers[idx % miniUsers.length]
        const createdAt = SEED_START + idx * 2 * DAY
        const playedAt = createdAt + (10 + (idx * 7) % 30) * DAY

        const songs = _pickSongs(playlist).map(({ youtubeId, title, duration }, songNum) => ({
            id: 's' + songIdx++,
            title,
            youtubeId,
            duration,
            url: `https://www.youtube.com/watch?v=${youtubeId}`,
            imgUrl: `https://i.ytimg.com/vi/${youtubeId}/mqdefault.jpg`,
            addedBy: createdBy,
            likedBy: [],
            addedAt: createdAt + songNum * 60 * 60 * 1000,   // an hour apart - fixed, so every seed run is the same
        }))

        return {
            name: playlist.name,
            tags: playlist.tags,
            imgUrl: songs[0].imgUrl,   // no cover chosen - the first song's picture
            createdBy,
            createdAt,
            playedAt,
            likedByUsers: [],
            songs,
            msgs: [],
        }
    })
}

// the picks, then songs from the playlist's genres in turns (one from each, again and again), no song twice
function _pickSongs({ genres, picks = [], start = 0, count }) {
    const songs = picks.map(([youtubeId, title, duration]) => ({ youtubeId, title, duration }))
    const usedIds = new Set(songs.map(song => song.youtubeId))
    const genreSongs = genres.map(genre => catalog.songs.filter(song => song.genres.includes(genre)).slice(start))

    for (let round = 0; songs.length < count && genreSongs.some(list => list[round]); round++) {
        for (const list of genreSongs) {
            const song = list[round]
            if (!song || usedIds.has(song.youtubeId) || songs.length >= count) continue
            songs.push(song)
            usedIds.add(song.youtubeId)
        }
    }
    return songs
}
