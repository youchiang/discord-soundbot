import fs from "node:fs";

import { config } from "./Container";
import { getSoundFilePath, getSoundsDir } from "./paths";

const getSoundsFromSoundFolder = () => {
  try {
    const files = fs.readdirSync(getSoundsDir());

    return files.filter((sound) =>
      config.acceptedExtensions.some((extension) => sound.endsWith(extension))
    );
  } catch (error) {
    if ((error as NodeJS.ErrnoException)?.code === "ENOENT") return [];
    throw error;
  }
};

const getSoundWithExtension = (sound: string) => {
  const [name, extension] = sound.split(".");

  return { extension, name };
};

export const getSoundsWithExtension = () => getSoundsFromSoundFolder().map(getSoundWithExtension);
export const getSounds = () => getSoundsWithExtension().map((sound) => sound.name);
export const getExtensionForSound = (name: string) => {
  const sound = getSoundsWithExtension().find((sound) => sound.name === name);
  if (!sound) throw new Error(`Sound \`${name} does not exist.\``);

  return sound.extension;
};
export const getPathForSound = (sound: string) =>
  getSoundFilePath(`${sound}.${getExtensionForSound(sound)}`);
export const existsSound = (name: string) => getSounds().includes(name);
