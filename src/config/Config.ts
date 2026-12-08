import fs from "node:fs";
import path from "node:path";
import camelCase from "lodash/camelCase";

import { getConfigPath } from "~/util/paths";

import type ConfigInterface from "./ConfigInterface";
import type { ConfigValue } from "./ConfigInterface";
import DEFAULT_CONFIG from "./DefaultConfig";

export default class Config implements ConfigInterface {
  public clientId!: string;
  public token!: string;

  public language!: string;
  public prefix!: string;
  public acceptedExtensions!: string[];
  public maximumFileSize!: number;
  public cleanup!: "none" | "sounds" | "all";
  public stayInChannel!: boolean;
  public timeout!: number;
  public game!: string;
  public elevatedRoles!: string[];
  public channelWhitelist!: string[];

  private get configPath(): string {
    return getConfigPath();
  }
  private readonly MODIFIABLE_FIELDS = [
    "language",
    "prefix",
    "acceptedExtensions",
    "maximumFileSize",
    "cleanup",
    "stayInChannel",
    "timeout",
    "game",
    "elevatedRoles",
    "channelWhitelist",
  ];

  private readonly JSON_KEYS = ["clientId", "token", ...this.MODIFIABLE_FIELDS];
  private readonly ARRAY_VALUES = ["acceptedExtensions", "elevatedRoles"];

  // biome-ignore lint/suspicious/noExplicitAny: we make sure that the type is correct all around this class
  [index: string]: any;

  constructor() {
    this.initialize();
  }

  public has(field: string) {
    return this.MODIFIABLE_FIELDS.includes(field);
  }

  public set(field: string, value: string[], persist = true): ConfigValue {
    if (!this.JSON_KEYS.includes(field)) throw Error(`Unknown config option: ${field}`);

    let newValue: ConfigValue;

    switch (typeof this[field]) {
      case "string":
        newValue = field === "game" ? value.join(" ") : value[0];
        break;
      case "number":
        newValue = Number.parseFloat(value[0]);
        break;
      case "boolean":
        newValue = value[0].toLowerCase() === "true";
        break;
      // case "object":
      default:
        newValue = value;
        break;
    }

    this[field] = newValue;
    if (persist) this.writeToConfig();

    return newValue;
  }

  public setFrom(data: ConfigInterface) {
    Object.keys(data).forEach((field) => {
      this[field] = data[field];
    });
  }

  private initialize() {
    this.initializeDefaultConfig();
    if (fs.existsSync(this.configPath)) {
      this.initializeWithSavedConfig();
    }

    this.initializeFromEnvironmentVariables();
  }

  private initializeDefaultConfig() {
    this.setFrom(DEFAULT_CONFIG);
  }

  private initializeWithSavedConfig() {
    const raw = fs.readFileSync(this.configPath, "utf8");
    if (!raw) return;

    const savedConfig = JSON.parse(raw) as ConfigInterface;
    this.setFrom(savedConfig);
  }

  private initializeFromEnvironmentVariables() {
    const matchingEnvKeys = Object.keys(process.env).filter((envKey) =>
      this.JSON_KEYS.includes(camelCase(envKey))
    );

    if (matchingEnvKeys.length === 0) return;

    matchingEnvKeys.forEach((envKey) => {
      // biome-ignore lint/style/noNonNullAssertion: already filtered above
      let envValue = [process.env[envKey]!];
      const configKey = camelCase(envKey);

      if (this.ARRAY_VALUES.includes(configKey)) {
        envValue = envValue[0].split(",");
      }

      this.set(configKey, envValue, false);
    });

    this.writeToConfig();
  }

  private writeToConfig() {
    const targetPath = this.configPath;
    const content = JSON.stringify(this, this.JSON_KEYS, 2);
    const tmpPath = `${targetPath}.tmp`;

    try {
      fs.mkdirSync(path.dirname(targetPath), { recursive: true });
      fs.writeFileSync(tmpPath, content, "utf8");
      fs.renameSync(tmpPath, targetPath);
    } catch (error) {
      try {
        if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
      } catch {
        // Ignore cleanup failure
      }

      const code = (error as NodeJS.ErrnoException)?.code;
      if (code === "EBUSY" || code === "EXDEV") {
        try {
          fs.writeFileSync(targetPath, content, "utf8");
          return;
        } catch (fallbackError) {
          console.error(fallbackError);
          return;
        }
      }

      console.error(error);
    }
  }
}
