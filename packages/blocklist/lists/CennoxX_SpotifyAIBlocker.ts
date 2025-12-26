import { BaseBlocklist, registry, blocklistLookupMethods } from "../";

class blocklist extends BaseBlocklist<
    [blocklistLookupMethods.ArtistName, blocklistLookupMethods.SpotifyArtist]
> {
    readonly id = "CennoxX_SpotifyAIBlocker";
    readonly credits = "https://github.com/CennoxX/spotify-ai-blocker";
    readonly upstreamUrl = new URL("https://raw.githubusercontent.com/CennoxX/spotify-ai-blocker/refs/heads/main/SpotifyAiArtists.csv");
    readonly allowDiskCache = true;
    override readonly maxAgeMs = 1000 * 60 * 60 * 24

    constructor() {
        super([blocklistLookupMethods.ArtistName, blocklistLookupMethods.SpotifyArtist]);
    }

    protected parse(raw: string) {
        return raw
            .split("\n")
            .filter(line => !line.includes("artist,id"))
            .map(line => ({
                ids: {
                    [blocklistLookupMethods.ArtistName]: line.split(",")[0],
                    [blocklistLookupMethods.SpotifyArtist]: line.split(",")[1]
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
