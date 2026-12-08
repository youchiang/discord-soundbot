import fs from "node:fs";
import path from "node:path";

const SAMPLE_EXTENSIONS = [".mp3", ".wav"];

export const getDataDir = (): string => process.env.DATA_DIR?.trim() || "";

export const getConfigPath = (): string => {
  const dataDir = getDataDir();
  return dataDir
    ? path.join(dataDir, "config.json")
    : path.join(process.cwd(), "config", "config.json");
};

export const getDbPath = (): string => {
  const dataDir = getDataDir();
  return dataDir ? path.join(dataDir, "db.json") : "db.json";
};

export const getSoundsDir = (): string => {
  const dataDir = getDataDir();
  return dataDir ? path.join(dataDir, "sounds") : "sounds";
};

export const getSoundFilePath = (filename: string): string => {
  const dataDir = getDataDir();
  // Keep forward slash when DATA_DIR is unset for cross-platform consistency
  return dataDir ? path.join(dataDir, "sounds", filename) : `sounds/${filename}`;
};

export const getCookiesPath = (): string => {
  const dataDir = getDataDir();
  return dataDir ? path.join(dataDir, "cookies.txt") : path.join(process.cwd(), "cookies.txt");
};

const findBundledSoundsDir = (targetDir: string): string | undefined => {
  const resolvedTarget = path.resolve(targetDir);
  const candidates = [
    path.resolve(__dirname, "..", "..", "..", "sounds"),
    path.resolve(__dirname, "..", "..", "sounds"),
    path.join(process.cwd(), "sounds"),
  ];

  return candidates.find(
    (candidate) => path.resolve(candidate) !== resolvedTarget && fs.existsSync(candidate)
  );
};

export const ensureDataDirectories = (): void => {
  const configDir = path.dirname(getConfigPath());
  const dbDir = path.dirname(getDbPath());
  const soundsDir = getSoundsDir();

  fs.mkdirSync(configDir, { recursive: true });
  if (dbDir !== ".") {
    fs.mkdirSync(dbDir, { recursive: true });
  }
  fs.mkdirSync(soundsDir, { recursive: true });

  if (!getDataDir()) return;

  try {
    if (fs.readdirSync(soundsDir).length > 0) return;

    const bundledSoundsDir = findBundledSoundsDir(soundsDir);
    if (!bundledSoundsDir) return;

    for (const file of fs.readdirSync(bundledSoundsDir)) {
      if (!SAMPLE_EXTENSIONS.some((ext) => file.endsWith(ext))) continue;
      fs.copyFileSync(path.join(bundledSoundsDir, file), path.join(soundsDir, file));
    }
  } catch (error) {
    console.error("Failed to initialize sample sounds:", error);
  }
};
