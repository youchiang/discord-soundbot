import fs from "node:fs";
import path from "node:path";

import Config from "../Config";

jest.mock("node:fs");
const randomString = (length: number) => Math.random().toString(36).substring(0, length);

describe("Default config", () => {
  const testedConfig = new Config();

  test("Default clientID and token are empty", () => {
    expect(testedConfig.clientId).toBe("");
    expect(testedConfig.token).toBe("");
  });

  test("Default language is English", () => {
    expect(testedConfig.language).toBe("en");
  });

  test("Default command prefix is !", () => {
    expect(testedConfig.prefix).toBe("!");
  });

  test("Default whitelisted extensions are mp3 and wav files", () => {
    expect(testedConfig.acceptedExtensions).toEqual([".mp3", ".wav"]);
  });

  test("Default maximum filesize is 1MB", () => {
    expect(testedConfig.maximumFileSize).toBe(1000000);
  });

  test("Default setting to cleanup is none", () => {
    expect(testedConfig.cleanup).toEqual("none");
  });

  test("Default setting to stay in the channel is false", () => {
    expect(testedConfig.stayInChannel).toBe(false);
  });

  test("Default game is not set", () => {
    expect(testedConfig.game).toBe("SoundBoard");
  });
});

describe("Setting config from Environment Variables", () => {
  const OLD_ENVIRONMENT_VARIABLES = { ...process.env };

  beforeEach(() => {
    process.env = { ...OLD_ENVIRONMENT_VARIABLES };
  });

  afterEach(() => {
    process.env = { ...OLD_ENVIRONMENT_VARIABLES };
  });

  test("You can overwrite any string value from the environment", () => {
    process.env.CLIENT_ID = randomString(20);
    process.env.TOKEN = randomString(20);
    process.env.LANGUAGE = randomString(2);
    process.env.PREFIX = randomString(1);
    process.env.GAME = randomString(20);

    const testedConfig = new Config();

    expect(testedConfig.clientId).toEqual(process.env.CLIENT_ID);
    expect(testedConfig.token).toEqual(process.env.TOKEN);
    expect(testedConfig.language).toEqual(process.env.LANGUAGE);
    expect(testedConfig.prefix).toEqual(process.env.PREFIX);
    expect(testedConfig.game).toEqual(process.env.GAME);
  });

  test("You can set boolean config values to `true` from the environment", () => {
    process.env.CLEANUP = "all";
    process.env.STAY_IN_CHANNEL = "TruE";

    const testedConfig = new Config();

    expect(testedConfig.cleanup).toEqual("all");
    expect(testedConfig.stayInChannel).toBe(true);
  });

  test("You can set boolean config values to `false` from the environment", () => {
    process.env.CLEANUP = "sounds";
    process.env.STAY_IN_CHANNEL = "neen";

    const testedConfig = new Config();

    expect(testedConfig.cleanup).toEqual("sounds");
    expect(testedConfig.stayInChannel).toBe(false);
  });

  test("You can set array config values by using comma seperation", () => {
    process.env.ACCEPTED_EXTENSIONS = ".mp3,.ogg,.wav,.mp4,.flac";
    process.env.ELEVATED_ROLES = "admin,test";

    const testedConfig = new Config();

    expect(testedConfig.acceptedExtensions).toEqual([".mp3", ".ogg", ".wav", ".mp4", ".flac"]);
    expect(testedConfig.elevatedRoles).toEqual(["admin", "test"]);
  });

  test("Writes config synchronously only once when multiple env vars are set", () => {
    const writeFileSyncSpy = jest.spyOn(fs, "writeFileSync");
    const renameSyncSpy = jest.spyOn(fs, "renameSync");

    process.env.CLIENT_ID = "123456789";
    process.env.TOKEN = "secret-token";
    process.env.PREFIX = "?";

    new Config();

    expect(writeFileSyncSpy).toHaveBeenCalledTimes(1);
    expect(renameSyncSpy).toHaveBeenCalledTimes(1);
  });

  test("Writes config into DATA_DIR when DATA_DIR is set", () => {
    const writeFileSyncSpy = jest.spyOn(fs, "writeFileSync");
    const renameSyncSpy = jest.spyOn(fs, "renameSync");

    process.env.DATA_DIR = "/custom/data";
    process.env.CLIENT_ID = "123456789";

    new Config();

    const expectedConfigPath = path.join("/custom/data", "config.json");
    expect(writeFileSyncSpy).toHaveBeenCalledWith(
      `${expectedConfigPath}.tmp`,
      expect.any(String),
      "utf8"
    );
    expect(renameSyncSpy).toHaveBeenCalledWith(`${expectedConfigPath}.tmp`, expectedConfigPath);
  });
});
