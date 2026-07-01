self.importScripts("https://cdn.jsdelivr.net/npm/hash-wasm@4.12.0/dist/index.umd.min.js");

self.onmessage = async function (event) {
  const { type, file, text } = event.data;

  try {
    if (type === "text") {
      const encoder = new TextEncoder();
      const data = encoder.encode(text);

      const md5 = await hashwasm.md5(data);
      const sha1 = await hashwasm.sha1(data);
      const sha256 = await hashwasm.sha256(data);
      const sha384 = await hashwasm.sha384(data);

      self.postMessage({
        type: "done",
        hash: { md5, sha1, sha256, sha384 }
      });

      return;
    }

    if (type === "file") {
      const chunkSize = 8 * 1024 * 1024;
      const totalChunks = Math.ceil(file.size / chunkSize);

      const md5Hasher = await hashwasm.createMD5();
      const sha1Hasher = await hashwasm.createSHA1();
      const sha256Hasher = await hashwasm.createSHA256();
      const sha384Hasher = await hashwasm.createSHA384();

      for (let currentChunk = 0; currentChunk < totalChunks; currentChunk++) {
        const start = currentChunk * chunkSize;
        const end = Math.min(start + chunkSize, file.size);

        const chunk = file.slice(start, end);
        const buffer = await chunk.arrayBuffer();
        const bytes = new Uint8Array(buffer);

        md5Hasher.update(bytes);
        sha1Hasher.update(bytes);
        sha256Hasher.update(bytes);
        sha384Hasher.update(bytes);

        const percent = Math.round(((currentChunk + 1) / totalChunks) * 100);

        self.postMessage({
          type: "progress",
          percent,
          text: `Processing... ${percent}%`
        });
      }

      self.postMessage({
        type: "done",
        hash: {
          md5: md5Hasher.digest(),
          sha1: sha1Hasher.digest(),
          sha256: sha256Hasher.digest(),
          sha384: sha384Hasher.digest()
        }
      });

      return;
    }

    self.postMessage({
      type: "error",
      message: "Invalid worker request."
    });
  } catch (error) {
    self.postMessage({
      type: "error",
      message: error?.message || "Worker failed to process hash."
    });
  }
};