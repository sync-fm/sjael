import { blocklistLookupMethods, registry } from ".";

console.log(
    registry.isBlocked(blocklistLookupMethods.ArtistName,
        "shady maze"
    )
)
console.log("Total lists loaded:", registry.length)
console.log("Total entries in blocklists:", registry.totalLength)
registry.info();