import { REAL_STAR_CATALOG } from '../src/core/catalog/stars';
import {
  STAR_RECORD_FLOAT_STRIDE,
  packStarCatalogBinary,
  unpackStarChunkToAttributes,
} from '../src/core/starCatalogPipeline';

/**
 * Pure TypeScript CLI data-pipeline script that packs the Gaia/Hipparcos star catalog
 * plus a 60,000-star Milky Way disk/bulge field into binary Float32Array chunks
 * and verifies stride/bounds integrity.
 */
function main(): void {
  const argv = (globalThis as { readonly process?: { readonly argv?: readonly string[] } }).process
    ?.argv;
  const countArg = Number(argv?.[2] ?? 60_000);
  const bgCount = Number.isFinite(countArg) && countArg > 0 ? Math.floor(countArg) : 60_000;

  const chunk = packStarCatalogBinary(REAL_STAR_CATALOG, bgCount, 0);
  const attrs = unpackStarChunkToAttributes(chunk);

  if (chunk.buffer.length !== chunk.count * STAR_RECORD_FLOAT_STRIDE) {
    throw new Error('Packed star chunk byte-stride mismatch');
  }
  if (attrs.positions.length !== chunk.count * 3) {
    throw new Error('Unpacked star attribute buffer mismatch');
  }

  const bytesKb = (chunk.buffer.byteLength / 1024).toFixed(1);
  console.log(
    `Packed ${chunk.count.toLocaleString()} Gaia/Milky Way stars ` +
      `(${bytesKb} KiB Float32Array, ${STAR_RECORD_FLOAT_STRIDE} floats/star).`,
  );
}

main();
