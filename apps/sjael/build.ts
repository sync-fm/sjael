
Bun.build({
    outdir: "./dist",
    entrypoints: ["./index.ts"],
    target: "bun",
    tsconfig: "../../tsconfig.json",
    packages: "bundle"
})