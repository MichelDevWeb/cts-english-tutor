/**
 * File storage used by the API. Production and `wrangler dev` use R2 (r2FileStore);
 * tests use memoryFileStore. Every put carries the SHA-256 the client announced, so
 * storage rejects bytes that do not match and a replayed upload can only write the same bytes.
 */
export interface StoredFile {
  size: number;
  /** Lowercase hex, or null when the object was stored without a checksum. */
  sha256: string | null;
  contentType: string | null;
}

export interface FileStore {
  /** Throws ChecksumMismatchError when the bytes do not hash to `sha256`. */
  put(
    key: string,
    body: ReadableStream<Uint8Array>,
    opts: { sha256: string; contentType: string; size: number },
  ): Promise<void>;
  head(key: string): Promise<StoredFile | null>;
  get(key: string): Promise<(StoredFile & { body: ReadableStream<Uint8Array> }) | null>;
}

export class ChecksumMismatchError extends Error {
  constructor() {
    super("checksum_mismatch");
  }
}

function hex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function r2FileStore(bucket: R2Bucket): FileStore {
  const meta = (o: R2Object): StoredFile => ({
    size: o.size,
    sha256: o.checksums.sha256 ? hex(o.checksums.sha256) : null,
    contentType: o.httpMetadata?.contentType ?? null,
  });
  return {
    async put(key, body, opts) {
      try {
        await bucket.put(key, body, {
          sha256: opts.sha256,
          httpMetadata: { contentType: opts.contentType },
        });
      } catch (err) {
        // R2 refuses the write when the announced SHA-256 does not match the body.
        if (err instanceof Error && /sha-?256|checksum|digest/i.test(err.message)) {
          throw new ChecksumMismatchError();
        }
        throw err;
      }
    },
    async head(key) {
      const o = await bucket.head(key);
      return o ? meta(o) : null;
    },
    async get(key) {
      const o = await bucket.get(key);
      return o ? { ...meta(o), body: o.body } : null;
    },
  };
}

/** In-memory store for tests; checks the SHA-256 like R2 does. */
export function memoryFileStore(): FileStore & {
  objects: Map<string, StoredFile & { bytes: Uint8Array }>;
} {
  const objects = new Map<string, StoredFile & { bytes: Uint8Array }>();
  return {
    objects,
    async put(key, body, opts) {
      const bytes = new Uint8Array(await new Response(body).arrayBuffer());
      const sha256 = hex(await crypto.subtle.digest("SHA-256", bytes));
      if (sha256 !== opts.sha256) throw new ChecksumMismatchError();
      objects.set(key, { size: bytes.byteLength, sha256, contentType: opts.contentType, bytes });
    },
    async head(key) {
      const o = objects.get(key);
      return o ? { size: o.size, sha256: o.sha256, contentType: o.contentType } : null;
    },
    async get(key) {
      const o = objects.get(key);
      if (!o) return null;
      return {
        size: o.size,
        sha256: o.sha256,
        contentType: o.contentType,
        body: new Response(o.bytes).body!,
      };
    },
  };
}
