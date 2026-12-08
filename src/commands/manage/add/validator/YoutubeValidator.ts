import { InvalidUrlError } from "~/util/Errors";

import BaseValidator from "./BaseValidator";

export default class YoutubeValidator extends BaseValidator {
  private readonly VALID_HOSTS = [
    "www.youtube.com",
    "youtube.com",
    "m.youtube.com",
    "music.youtube.com",
    "youtu.be",
  ];

  public validate(name: string, url: string) {
    this.validateName(name);
    this.validateUniqueness(name);
    this.validateUrl(url);
  }

  private validateUrl(link: string) {
    try {
      const parsed = new URL(link);
      const isHttp = parsed.protocol === "http:" || parsed.protocol === "https:";
      if (isHttp && this.VALID_HOSTS.includes(parsed.hostname)) return;
    } catch {
      // Fall through to InvalidUrlError
    }

    throw new InvalidUrlError();
  }
}
