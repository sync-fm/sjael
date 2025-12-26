import { BaseBlocklist, registry, blocklistLookupMethods } from "../";
interface SoulOverAIArtist {
    "id": string;
    "name": string;
    "dateAdded": Date;
    "dateUpdated": Date;
    "comments": string[];
    "tags": string[];
    "spotify"?: string;
    "apple"?: string;
    "amazon"?: string;
    "youtube"?: string;
    "tiktok"?: string;
    "instagram"?: string;
    "urls": string[]
}
class blocklist extends BaseBlocklist<
    [blocklistLookupMethods.ArtistName, blocklistLookupMethods.SpotifyArtist, blocklistLookupMethods.AppleMusicArtist]
> {
    readonly id = "SouldOVerAI";
    readonly credits = "https://souloverai.com/";
    readonly upstreamUrl = new URL("https://raw.githubusercontent.com/romiem/ai-bands/refs/heads/main/dist/artists.json");
    readonly allowDiskCache = true;
    override readonly maxAgeMs = 1000 * 60 * 60 * 24

    constructor() {
        super([blocklistLookupMethods.ArtistName, blocklistLookupMethods.SpotifyArtist, blocklistLookupMethods.AppleMusicArtist]);
    }

    protected parse(raw: string) {
        return (JSON.parse(raw) as SoulOverAIArtist[])
            .map(artist => ({
                ids: {
                    [blocklistLookupMethods.ArtistName]: artist.name,
                    [blocklistLookupMethods.SpotifyArtist]: artist.spotify ?? artist.id,
                    [blocklistLookupMethods.AppleMusicArtist]: artist.apple ?? artist.id
                },
            }));
    }
}

/* create list -> fetch if not cached -> register */
export default async function () {
    const list = new blocklist();
    await list.load();
    registry.register(list);
}
