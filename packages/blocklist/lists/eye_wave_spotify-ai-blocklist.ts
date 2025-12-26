import { BaseBlocklist, registry, blocklistLookupMethods } from "../";

class blocklist extends BaseBlocklist<
    [blocklistLookupMethods.SpotifyArtist]
> {
    readonly id = "EyeWave_SpotifyAIBlocklist";
    readonly credits = "https://github.com/eye-wave/spotify-ai-blocklist/tree/main";
    readonly upstreamUrl = new URL("https://raw.githubusercontent.com/eye-wave/spotify-ai-blocklist/refs/heads/main/ai-list.txt");
    readonly allowDiskCache = true;
    override readonly maxAgeMs = 1000 * 60 * 60 * 24

    constructor() {
        super([blocklistLookupMethods.SpotifyArtist]);
    }

    protected parse(raw: string) {
        return raw
            .split("\n")
            .map(line => ({
                ids: {
                    [blocklistLookupMethods.SpotifyArtist]: line.split("/artist/")[1]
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
