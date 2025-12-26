import type { LookupMethod, BlocklistEntity } from "./types";

class StringPool {
    private pool = new Map<string, string>();

    intern(value: string): string {
        const key = value.toLowerCase();
        const existing = this.pool.get(key);
        if (existing) return existing;
        this.pool.set(key, key);
        return key;
    }
}

type EntityIndex = number;
type LookupKey = string;

class LookupIndex {
    private index = new Map<LookupKey, EntityIndex[]>();

    add(method: LookupMethod, value: string, entityId: EntityIndex) {
        const key = `${method}:${value}`;
        const bucket = this.index.get(key);
        if (bucket) bucket.push(entityId);
        else this.index.set(key, [entityId]);
    }

    get(method: LookupMethod, value: string): EntityIndex[] {
        return this.index.get(`${method}:${value}`) ?? [];
    }
}

function levenshtein(a: string, b: string): number {
    const dp = Array.from({ length: a.length + 1 }, () =>
        new Array(b.length + 1).fill(0)
    );

    for (let i = 0; i <= a.length; i++) dp[i]![0] = i;
    for (let j = 0; j <= b.length; j++) dp[0]![j] = j;

    for (let i = 1; i <= a.length; i++) {
        for (let j = 1; j <= b.length; j++) {
            dp[i]![j] = Math.min(
                dp[i - 1]![j] + 1,
                dp[i]![j - 1] + 1,
                dp[i - 1]![j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
            );
        }
    }
    return dp[a.length]![b.length];
}

class BKNode {
    constructor(
        public term: string,
        public children = new Map<number, BKNode>()
    ) { }
}

class BKTree {
    private root?: BKNode;

    add(term: string) {
        if (!this.root) {
            this.root = new BKNode(term);
            return;
        }

        let node = this.root;
        while (true) {
            const d = levenshtein(term, node.term);
            const child = node.children.get(d);
            if (!child) {
                node.children.set(d, new BKNode(term));
                return;
            }
            node = child;
        }
    }

    search(term: string, maxDist: number): string[] {
        const results: string[] = [];

        const visit = (node: BKNode) => {
            const d = levenshtein(term, node.term);
            if (d <= maxDist) results.push(node.term);

            for (const [k, child] of node.children) {
                if (k >= d - maxDist && k <= d + maxDist) {
                    visit(child);
                }
            }
        };

        if (this.root) visit(this.root);
        return results;
    }
}

class FuzzyIndex {
    private trees = new Map<LookupMethod, BKTree>();

    add(method: LookupMethod, value: string) {
        let tree = this.trees.get(method);
        if (!tree) {
            tree = new BKTree();
            this.trees.set(method, tree);
        }
        tree.add(value);
    }

    search(
        method: LookupMethod,
        value: string,
        maxDistance = 2
    ): string[] {
        return this.trees.get(method)?.search(value, maxDistance) ?? [];
    }
}

export abstract class BaseBlocklist<
    Methods extends readonly LookupMethod[],
    Meta extends object = {}
> {
    readonly abstract id: string;
    readonly abstract credits: string;
    readonly abstract upstreamUrl: URL;
    readonly abstract allowDiskCache: boolean;
    readonly abstract maxAgeMs: number;

    readonly availableLookupMethods: Methods;

    protected readonly strings = new StringPool();
    protected readonly index = new LookupIndex();
    protected readonly fuzzy = new FuzzyIndex();

    protected entities: BlocklistEntity<Methods[number], Meta>[] = [];
    lastUpdated?: Date;

    public get length(): number {
        return this.entities.length;
    }

    protected constructor(methods: Methods) {
        this.availableLookupMethods = methods;
    }

    protected abstract parse(
        raw: string
    ): BlocklistEntity<Methods[number], Meta>[];

    protected buildIndex(
        entities: BlocklistEntity<Methods[number], Meta>[]
    ) {
        this.entities = entities;

        entities.forEach((entity, entityId) => {
            for (const [method, rawValue] of Object.entries(entity.ids)) {
                if (!rawValue) continue;

                const value = this.strings.intern(rawValue as string);
                const m = method as Methods[number];

                this.index.add(m, value, entityId);
                this.fuzzy.add(m, value);
            }
        });
    }

    hasExact(method: Methods[number], value: string): boolean {
        const v = this.strings.intern(value);
        return this.index.get(method, v).length > 0;
    }

    findExact(
        method: Methods[number],
        value: string
    ): BlocklistEntity<Methods[number], Meta>[] {
        const v = this.strings.intern(value);
        const res = this.index
            .get(method, v)
            .map(i => this.entities[i]);
        if (!res || typeof res === "undefined") {
            return []
        }
        return res as BlocklistEntity<Methods[number], Meta>[]
    }

    findFuzzy(
        method: Methods[number],
        value: string,
        maxDistance = 2
    ): BlocklistEntity<Methods[number], Meta>[] {
        const matches = this.fuzzy.search(method, value, maxDistance);
        const res = matches.flatMap(v =>
            this.index.get(method, v).map(i => this.entities[i])
        );
        if (!res || typeof res === "undefined") {
            return []
        }
        return res as BlocklistEntity<Methods[number], Meta>[]
    }

    async tryReadFromDisk() {
        if (this.allowDiskCache) {
            const c = Bun.file("./cache/" + this.id + ".cache.json")
            if (await c.exists()) {
                const r = await c.json();
                this.buildIndex(r);
            } else {
                await this.update();
            }
            this.lastUpdated = new Date(c.lastModified)
        }
    }

    async load(forceFresh: boolean = false) {
        if (forceFresh) {
            await this.clearDiskCache();
            return await this.update();
        }
        const c = Bun.file("./cache/" + this.id + ".cache.json")
        if (!await c.exists()) {
            await this.clearDiskCache();
            return await this.update();
        }

        const ttl = new Date(c.lastModified).getTime() + this.maxAgeMs
        if (new Date(Date.now()).getTime() > ttl) {
            await this.clearDiskCache();
            return await this.update();
        } else {
            return await this.tryReadFromDisk();
        }
    }

    async clearDiskCache(): Promise<void> {
        const c = Bun.file("./cache/" + this.id + ".cache.json");
        if (await c.exists()) {
            await c.unlink();
        }
    }

    async update() {
        const raw = await fetch(this.upstreamUrl).then(r => r.text());
        const parsed = this.parse(raw);
        this.buildIndex(parsed);
        if (this.allowDiskCache) {
            Bun.file("./cache/" + this.id + ".cache.json").write(
                JSON.stringify(this.entities, null, 2)
            )
        }
        this.lastUpdated = new Date();
    }
}
