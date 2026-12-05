import { Config } from "@remotion/cli/config";

// Recordings from capture/ land in out/, and the video reads them from there.
Config.setPublicDir("out");
Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(95);
