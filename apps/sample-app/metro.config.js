import "expo/metro-config";
import path from "path";
import { fileURLToPath } from "url";
import { getDefaultConfig } from "expo/metro-config";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const config = getDefaultConfig(__dirname);

config.watchFolders = [path.resolve(__dirname, "../../packages")];
config.resolver.nodeModulesPaths = [
  path.resolve(__dirname, "node_modules"),
  path.resolve(__dirname, "../../node_modules"),
];

export default config;
