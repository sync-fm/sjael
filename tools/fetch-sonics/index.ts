const hasPoetry = typeof Bun.which("poetry") === "string"
const hasInstalledDeps = await checkInstalledDeps();

async function checkInstalledDeps() {
    const plf = Bun.file("./poetry.lock")
    const poetryLock = await plf.exists()
    const hasPip = typeof Bun.which("pip") === "string"
    if (!hasPip || !poetryLock) return false

    const hasExtraDeps = await (await plf.text()).includes("onnxscript")
    if (!hasExtraDeps) {
        return false
    };
    return true;
}

async function installDeps() {
    const [poetryInstallOut, extrasInstallOut] = await Promise.all([
        Bun.spawnSync({
            cmd: ["poetry", "install", "--no-root"]
        }).stdout.toString().split("\n").toReversed().slice(0, 3).toReversed().filter((l) => l.length > 0).join("\n"),
        Bun.spawnSync({
            cmd: ["poetry", "add", "onnxscript"]
        }).stdout.toString().split("\n").toReversed().slice(0, 3).toReversed().filter((l) => l.length > 0).join("\n"),
    ])
    console.log(poetryInstallOut, extrasInstallOut)
}

async function run() {
    const proc = Bun.spawn({
        cmd: ["poetry", "run", "python", "convert_to_onnx.py"],
        terminal: {
            cols: 80,
            rows: 24,
            data(term, data) {
                process.stdout.write(data);
            },
        }
    })
    await proc.exited;
    if (proc.exitCode !== 0) {
        console.error(
            "Something went wrong trying to convert the sonics model to onnx."
        )
    } else {
        console.log(
            "Success!"
        )
    }
}

console.log("Trying to fetch & convert the sonics model to onnx...")
console.log("checking deps")
console.log("Poetry found:", hasPoetry)
console.log("Deps installed:", hasInstalledDeps)

if (!hasPoetry) {
    console.error("Poetry not found. Please install it and try again.")
    process.exit(1)
}

if (!hasInstalledDeps) {
    console.log("Installing deps.")
    await installDeps();
}

console.log("here goes nothing")
await run();
export { }