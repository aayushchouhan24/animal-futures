import { audios } from "./audios";

type AudioMap = Record<string, HTMLAudioElement>;

class AudioManager {
    private audioMap: AudioMap = {};

    constructor() {
        this.preload();
    }

    private preload() {
        audios.forEach(({ name, src }) => {
            if (!this.audioMap[name]) {
                const audio = new Audio(src);
                audio.preload = "auto";
                this.audioMap[name] = audio;
            }
        });
    }

    get(name: string): HTMLAudioElement | null {
        return this.audioMap[name] ?? null;
    }
}

export const audioManager = new AudioManager();
