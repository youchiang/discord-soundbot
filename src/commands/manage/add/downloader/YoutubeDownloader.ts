import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import util from "node:util";
import ffmpeg from "fluent-ffmpeg";

import getSecondsFromTime from "~/util/getSecondsFromTime";
import localize from "~/util/i18n/localize";
import { getCookiesPath, getSoundFilePath, getSoundsDir } from "~/util/paths";

import type DownloadOptions from "../CommandOptions";
import type { ConvertOptions } from "../CommandOptions";
import YoutubeValidator from "../validator/YoutubeValidator";
import BaseDownloader from "./BaseDownloader";

const execFileAsync = util.promisify(execFile);

export default class YoutubeDownloader extends BaseDownloader {
  protected readonly validator: YoutubeValidator;

  constructor() {
    super();
    this.validator = new YoutubeValidator();
  }

  public async handle(message: Message, params: string[]) {
    if (params.length < 2 || params.length > 4) return;

    const [soundName, url, start, end] = params;

    try {
      this.validator.validate(soundName, url);
      await this.addSound({ end, soundName, start, url });
      message.channel.send(localize.t("commands.add.success", { name: soundName }));
    } catch (error) {
      this.handleError(message, error as Error);
    }
  }

  private async addSound({ url, start, end, soundName }: DownloadOptions) {
    const startTime = getSecondsFromTime(start);
    const endTime = getSecondsFromTime(end);
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "soundbot-"));

    try {
      const inputPath = await this.download(url, tmpDir);
      await this.convert({ endTime, inputPath, soundName, startTime });
    } finally {
      fs.rmSync(tmpDir, { force: true, recursive: true });
    }
  }

  private async download(url: string, tmpDir: string): Promise<string> {
    const args = [
      "--no-playlist",
      "-f",
      "bestaudio/best",
      "--js-runtimes",
      "node",
      "-o",
      path.join(tmpDir, "audio.%(ext)s"),
    ];

    const cookiesPath = getCookiesPath();
    if (fs.existsSync(cookiesPath)) {
      args.push("--cookies", cookiesPath);
    }

    args.push("--", url);

    await execFileAsync("yt-dlp", args);

    const downloadedFile = fs.readdirSync(tmpDir)[0];
    if (!downloadedFile) {
      throw new Error("yt-dlp did not produce an output file.");
    }

    return path.join(tmpDir, downloadedFile);
  }

  private convert({
    inputPath,
    soundName,
    startTime,
    endTime,
  }: ConvertOptions & { inputPath: string }) {
    fs.mkdirSync(getSoundsDir(), { recursive: true });
    let ffmpegCommand = ffmpeg(inputPath)
      .toFormat("mp3")
      .output(getSoundFilePath(`${soundName}.mp3`));

    if (startTime) ffmpegCommand = ffmpegCommand.setStartTime(startTime);
    if (startTime && endTime) ffmpegCommand = ffmpegCommand.setDuration(endTime - startTime);

    return new Promise<void>((resolve, reject) => {
      ffmpegCommand
        .on("end", () => resolve())
        .on("error", reject)
        .run();
    });
  }
}
