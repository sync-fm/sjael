export enum blocklistLookupMethods {
    AppleMusicArtist = "AM_ARTIST_ID",
    AppleMusicAlbum = "AM_ALBUM_ID",
    AppleMusicTrack = "AM_TRACK_ID",
    ArtistName = "ARTIST_TRACK_STRING",
    TrackName = "TRACK_NAME_STRING",
    AlbumName = "ALBUM_NAME_STRING",
    SpotifyArtist = "SPOTIFY_ARTIST_ID",
    SpotifyAlbum = "SPOTIFY_ALBUM_ID",
    SpotifyTrack = "SPOTIFY_TRACK_ID",
}

export type LookupMethod = blocklistLookupMethods;

export type LookupMap<M extends LookupMethod> =
    Partial<Record<M, string>>;

export interface BlocklistEntity<
    M extends LookupMethod,
    Meta extends object = {}
> {
    ids: LookupMap<M>;
    meta?: Meta;
}