import { BlocklistRegistry } from "./registry";
export { BaseBlocklist } from "./base"
export * from "./types"
import { importAndLoad } from "./loader"
export const registry = new BlocklistRegistry();
await importAndLoad();