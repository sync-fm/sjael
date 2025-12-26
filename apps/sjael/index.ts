import { classifyBuffer } from "@sjael/classifier"
import { registry, BaseBlocklist, blocklistLookupMethods } from "@sjael/blocklist"
export { BaseBlocklist }

export interface SjaelInput {
    artists?: string[];
    trackName?: string;
    albumName?: string;

    audioBuffer?: ArrayBuffer;
}

enum validInputKeys {
    ARTIST = "ARTIST",
    TRACK = "TRACK",
    ALBUM = "ALBUM",
    BUFFER = "BUFFER"
}
type kVInput = keyof typeof validInputKeys

/**
 * @example
 * const sample = new Sjael({
 *      artists: ["shady maze"]
 * })
 * 
 * const isFoundInBlocklist = sample.lookuo();
 * // false
 * 
 * const samle2 = new Sjael({
 *      audioBuffer: await Bun.file("./song.mp3").arrayBuffer()
 * })
 * 
 * const syntheticProbabillity = await sample.classify();
 * // 0.03304
 */
export class Sjael {
    private validInputs: validInputKeys[];
    private readonly registry = registry;
    private input: SjaelInput;

    // Mapping valid input keys to their blocklist lookup methods
    private static lookupMethodMap = {
        [validInputKeys.ARTIST]: [
            blocklistLookupMethods.ArtistName,
            blocklistLookupMethods.SpotifyArtist,
            blocklistLookupMethods.AppleMusicArtist,
        ],
        [validInputKeys.TRACK]: [
            blocklistLookupMethods.TrackName,
            blocklistLookupMethods.SpotifyTrack,
            blocklistLookupMethods.AppleMusicTrack,
        ],
        [validInputKeys.ALBUM]: [
            blocklistLookupMethods.AlbumName,
            blocklistLookupMethods.SpotifyAlbum,
            blocklistLookupMethods.AppleMusicAlbum,
        ],
        [validInputKeys.BUFFER]: []
    };

    constructor(input: SjaelInput) {
        this.validInputs = [];

        if (input.albumName && input.albumName.length > 0) {
            this.validInputs.push(validInputKeys.ALBUM);
        }
        if (input.artists && input.artists.length > 0) {
            this.validInputs.push(validInputKeys.ARTIST);
        }
        if (input.trackName && input.trackName.length > 0) {
            this.validInputs.push(validInputKeys.TRACK);
        }
        if (input.audioBuffer && input.audioBuffer.byteLength > 0) {
            this.validInputs.push(validInputKeys.BUFFER);
        }

        this.input = input;
    }

    private can(use: (validInputKeys | kVInput) | (validInputKeys | kVInput)[]): boolean {
        let canUse = true;
        if (Array.isArray(use)) {
            use.map((i) => {
                const k = i as validInputKeys;
                if (!this.validInputs.includes(k)) {
                    canUse = false;
                }
            });
        } else {
            const k = use as validInputKeys;
            if (!this.validInputs.includes(k)) {
                return false;
            }
        }

        return canUse;
    }

    private inferLookupMethods(): [blocklistLookupMethods, string][] {
        let methodsWithTerms: [blocklistLookupMethods, string][] = [];

        this.validInputs.forEach((validInput) => {
            const correspondingMethods = Sjael.lookupMethodMap[validInput];

            if (validInput === validInputKeys.ARTIST && this.input.artists) {
                this.input.artists.forEach((artist) => {
                    correspondingMethods.forEach((method) => {
                        methodsWithTerms.push([method, artist]);
                    });
                });
            }
            if (validInput === validInputKeys.TRACK && this.input.trackName) {
                correspondingMethods.forEach((method) => {
                    methodsWithTerms.push([method, this.input.trackName!]);
                });
            }
            if (validInput === validInputKeys.ALBUM && this.input.albumName) {
                correspondingMethods.forEach((method) => {
                    methodsWithTerms.push([method, this.input.albumName!]);
                });
            }
        });

        return methodsWithTerms;
    }

    /**
     * Uses fuzzy searching across blocklists to see if the input appears in any blocklists.
     * @returns boolean
     */
    lookup() {
        const methodsWithTerms = this.inferLookupMethods();
        if (methodsWithTerms.length === 0) {
            throw new Error("No valid lookup methods found based on the input data.");
        }

        for (const [method, term] of methodsWithTerms) {
            const isBlocked = this.registry.isBlocked(method, term);
            if (isBlocked) {
                return true
            }
        }

        return false;
    }

    /**
     * Uses exact match to search across blocklists to see if the input appears in any blocklists.
     * @returns boolean
     */
    lookupStrict() {
        const methodsWithTerms = this.inferLookupMethods();
        if (methodsWithTerms.length === 0) {
            throw new Error("No valid lookup methods found based on the input data.");
        }

        for (const [method, term] of methodsWithTerms) {
            const isBlocked = this.registry.isBlockedStrict(method, term);
            if (isBlocked) {
                return true
            }
        }

        return false;
    }

    /**
     * Calculate probability of the input being synthetic.
     * @returns number - Float value showing the probability of the input being synthetic. Higher = more likely to be synthetic.
     */
    async classify() {
        if (!this.can("BUFFER")) {
            throw new Error("Your input was not valid for buffer classification.");
        }
        return await classifyBuffer(this.input.audioBuffer as ArrayBuffer);
    }
}