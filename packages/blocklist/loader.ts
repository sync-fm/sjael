import { join } from "node:path"
import { readdir, mkdir } from "node:fs/promises"

export async function importAndLoad(): Promise<void> {
    try {
        await readdir(join(import.meta.dir, "cache"))
    } catch { // Doesnt exist, Create it
        await mkdir(join(import.meta.dir, "cache"))
    }

    const lists = await readdir(join(import.meta.dir, "lists"), {
        withFileTypes: true
    })

    for (const file of lists) {
        if (file.isFile() && file.name.includes(".ts")) {
            const module = await import(join(file.parentPath, file.name))
            await module.default();
        } else {
        }

    }
}