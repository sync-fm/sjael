import infer from "./infer"
import { processAudioBuffer } from "./buff";
import type { BunFile } from "bun";

/**
 * Calculate probability of a sample file being synthetic.
 * @param file BunFile - Input File
 * @returns number - Float value showing the probability of the input being synthetic. Higher = more likely to be synthetic.
 */
export async function classifyFile(file: BunFile) {
    return await classifyBuffer(await file.arrayBuffer())
}

/**
 * Calculate probability of a sample buffer being synthetic.
 * @param inputBuffer ArrayBuffer - arrbuff containting the audio file you want to classify
 * @returns number - Float value showing the probability of the input being synthetic. Higher = more likely to be synthetic.
 */
export async function classifyBuffer(inputBuffer: ArrayBuffer): Promise<number> {
    let procBuff;
    let probRes;

    try {
        procBuff = await processAudioBuffer(inputBuffer)
        probRes = await infer(new Float32Array(procBuff.buff));
    } catch (err) {
        console.error(err as Error)
    }

    if (!probRes) {
        throw new Error("An error prevented classification of the buffer.")
    }
    return probRes;
}