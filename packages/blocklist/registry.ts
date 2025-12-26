import type { BaseBlocklist } from "./base";
import type { LookupMethod } from "./types";
import { yap } from "@tailtag/yapper";
export class BlocklistRegistry {
    private lists: BaseBlocklist<any, any>[] = [];

    get totalLength(): number {
        let total = 0;
        this.lists.map((l) => total += l.length)
        return total;
    }


    get length(): number {
        return this.lists.length;
    }

    register(list: BaseBlocklist<any, any>) {
        this.lists.push(list);
    }

    isBlocked(
        method: LookupMethod | LookupMethod[],
        value: string,
        minConfidence?: number
    ): boolean {
        return this.lists.some(list => {
            if (Array.isArray(method)) {
                return method.map((m) => {
                    return list.availableLookupMethods.includes(m) &&
                        list
                            .findFuzzy(m as any, value)
                            .some(e =>
                                minConfidence === undefined ||
                                (e.meta as any)?.confidence === undefined ||
                                (e.meta as any).confidence >= minConfidence
                            )
                })
            } else {
                return list.availableLookupMethods.includes(method) &&
                    list
                        .findFuzzy(method as any, value)
                        .some(e =>
                            minConfidence === undefined ||
                            (e.meta as any)?.confidence === undefined ||
                            (e.meta as any).confidence >= minConfidence
                        )
            }
        }

        );
    }

    info() {
        this.lists.map((l) => yap.kvTable(
            {
                "name": l.id,
                "credits": l.credits.replace("https://", ""),
                "last updated": `${l.lastUpdated?.toLocaleDateString()}`,
                "methods": l.availableLookupMethods,
                "entries": l.length
            }
        ))
        yap.kvTable({
            "total entries": this.totalLength,
            "lists": this.length,
        })
    }

    isBlockedStrict(
        method: LookupMethod | LookupMethod[],
        value: string,
        minConfidence?: number
    ): boolean {
        return this.lists.some(list => {
            if (Array.isArray(method)) {
                return method.map((m) => {
                    return list.availableLookupMethods.includes(m) &&
                        list
                            .findExact(m as any, value)
                            .some(e =>
                                minConfidence === undefined ||
                                (e.meta as any)?.confidence === undefined ||
                                (e.meta as any).confidence >= minConfidence
                            )
                })
            } else {
                return list.availableLookupMethods.includes(method) &&
                    list
                        .findExact(method as any, value)
                        .some(e =>
                            minConfidence === undefined ||
                            (e.meta as any)?.confidence === undefined ||
                            (e.meta as any).confidence >= minConfidence
                        )
            }
        })
    }
}