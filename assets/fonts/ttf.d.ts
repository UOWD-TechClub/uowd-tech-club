// Fonts are imported as their bytes: see the *.ttf rule in next.config.ts.
declare module "*.ttf" {
  const bytes: Uint8Array<ArrayBuffer>;
  export default bytes;
}
