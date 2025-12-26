import infer from "./infer"
import { processAudioBuffer } from "./buff";
import { yap } from "@tailtag/yapper";
import type { BunFile } from "bun";
import performance from "perf_hooks"

await classifyFile(await Bun.file(
    "./omens.mp3"
))

await classifyFile(await Bun.file(
    "./slop.mp3"
))

async function classifyFile(file: BunFile) {
    const start = performance.performance.now()
    await classifyAndOutput(await file.arrayBuffer(), file.name)
    yap.info(`Time taken: ${performance.performance.now() - start}ms`)
}

async function classifyAndOutput(inputBuffer: ArrayBuffer, sampleName: string = "sample") {
    const procBuff = await processAudioBuffer(inputBuffer)
    const probRes = await infer(new Float32Array(procBuff.buff));
    yap.kvTable({
        "Sample": sampleName,
        "Probabillity to be AI": `${probRes}`,
        "------------": "Raw input info",
        "input dur": procBuff.meta.duration,
        "input len": procBuff.meta.length,
        "input numc": procBuff.meta.channels,
        "input samplerate": procBuff.meta.inputSampleRate,
        "--------------": "Chunk info",
        "dur": procBuff.meta.chunkMeta.duration,
        "chunk start time": procBuff.meta.chunkMeta.startTime,
        "chunk end time": procBuff.meta.chunkMeta.endTime,
        "samplerate": procBuff.meta.chunkMeta.sampleRate,
        "frame start": procBuff.meta.chunkMeta.frameStart,
        "frame count": procBuff.meta.chunkMeta.frameCount,
    })

}