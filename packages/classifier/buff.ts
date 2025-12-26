import { AudioContext, OfflineAudioContext, AudioBuffer } from "node-web-audio-api";
interface pabMeta {
    chunkMeta: chunkExtractMeta,
    duration: number,
    length: number,
    channels: number,
    inputSampleRate: number
}
export async function processAudioBuffer(inputBuffer: ArrayBuffer): Promise<
    {
        buff: Float32Array<ArrayBuffer>,
        meta: pabMeta
    }> {
    const audioContext = new AudioContext({
        latencyHint: "playback"
    })
    const buffer = await audioContext.decodeAudioData(inputBuffer)
    const chunk = await extractMiddleSlice(buffer)
    audioContext.close();
    return {
        buff: chunk.buff.getChannelData(0),
        meta: {
            duration: buffer.duration,
            length: buffer.length,
            channels: buffer.numberOfChannels,
            inputSampleRate: buffer.sampleRate,
            chunkMeta: chunk.meta
        }
    }
    /*
    const wchunk = createWavHeader(chunk.getChannelData(0))
    const ac2 = new OfflineAudioContext({
        sampleRate: 44100,
        numberOfChannels: 2,
        length: 441000
    })
    const finalBuffer = await ac2.decodeAudioData(wchunk.buffer as ArrayBuffer)
    console.log("final buff info")
    console.log("d:", finalBuffer.duration, "numc:", finalBuffer.numberOfChannels, "sr:", finalBuffer.sampleRate)
    return finalBuffer.getChannelData(0)
    */
}

interface chunkExtractMeta {
    duration: number,
    startTime: number,
    endTime: number,
    sampleRate: number,
    frameStart: number,
    frameCount: number
}
async function extractMiddleSlice(originalBuffer: AudioBuffer, sliceDuration = 5): Promise<{ buff: AudioBuffer, meta: chunkExtractMeta }> {
    // Find the middle time
    const duration = originalBuffer.duration;
    const startTime = Math.max(0, (duration - sliceDuration) / 2);
    const endTime = startTime + sliceDuration;
    const sampleRate = 44100;
    const frameStart = Math.floor(startTime * sampleRate);
    const frameCount = Math.floor(sliceDuration * sampleRate);


    // Create new buffer with extracted frames
    const sliceBuffer = new AudioBuffer({
        length: frameCount,
        numberOfChannels: originalBuffer.numberOfChannels,
        sampleRate: sampleRate
    });

    for (let c = 0; c < originalBuffer.numberOfChannels; c++) {
        const origData = originalBuffer.getChannelData(c);
        const sliceData = sliceBuffer.getChannelData(c);
        sliceData.set(origData.subarray(frameStart, frameStart + frameCount));
    }

    const offlineCtx = new OfflineAudioContext(
        originalBuffer.numberOfChannels,
        frameCount,
        sampleRate
    );

    const source = offlineCtx.createBufferSource();
    source.buffer = sliceBuffer;
    source.connect(offlineCtx.destination);
    source.start();

    const renderedBuffer = await offlineCtx.startRendering();
    return {
        buff: renderedBuffer,
        meta: {
            duration,
            startTime,
            endTime,
            sampleRate,
            frameStart,
            frameCount
        }
    }
}

/** 
 * Helper to wrap the Float32Array in a WAV header for file output
 */
export function createWavHeader(samples: Float32Array, sampleRate = 44100, numChannels = 2): Uint8Array {
    const header = new ArrayBuffer(44);
    const view = new DataView(header);

    view.setUint32(0, 0x52494646, false); // "RIFF"
    view.setUint32(4, 36 + samples.byteLength, true);
    view.setUint32(8, 0x57415645, false); // "WAVE"
    view.setUint32(12, 0x666d7420, false); // "fmt "
    view.setUint32(16, 16, true);
    view.setUint16(20, 3, true);           // Format 3 = IEEE Float
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * numChannels * 4, true);
    view.setUint16(32, numChannels * 4, true);
    view.setUint16(34, 32, true);
    view.setUint32(36, 0x64617461, false); // "data"
    view.setUint32(40, samples.byteLength, true);

    const wav = new Uint8Array(header.byteLength + samples.byteLength);
    wav.set(new Uint8Array(header), 0);
    wav.set(new Uint8Array(samples.buffer), header.byteLength);
    return wav;
}
