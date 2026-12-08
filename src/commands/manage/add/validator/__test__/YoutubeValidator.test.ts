import { InvalidUrlError } from "~/util/Errors";

import YoutubeValidator from "../YoutubeValidator";

jest.mock("~/util/SoundUtil", () => ({
  existsSound: jest.fn(() => false),
}));

describe("YoutubeValidator", () => {
  const validator = new YoutubeValidator();

  test.each([
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "https://youtube.com/watch?v=dQw4w9WgXcQ",
    "https://m.youtube.com/watch?v=dQw4w9WgXcQ",
    "https://music.youtube.com/watch?v=dQw4w9WgXcQ",
    "https://youtu.be/dQw4w9WgXcQ",
  ])("accepts valid YouTube URL: %s", (url) => {
    expect(() => validator.validate("testclip", url)).not.toThrow();
  });

  test.each([
    "not-a-url",
    "ftp://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "https://example.com/watch?v=dQw4w9WgXcQ",
    "https://evil-youtube.com/watch?v=dQw4w9WgXcQ",
  ])("rejects invalid URL: %s", (url) => {
    expect(() => validator.validate("testclip", url)).toThrow(InvalidUrlError);
  });
});
