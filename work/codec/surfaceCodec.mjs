// src/demos/desert-temple-guard/surfaceCodec.ts
var QUAD_NEIGHBOURS = [
  [[0, -1, -1], [0, 0, -1], [0, 0, 0], [0, -1, 0]],
  [[-1, 0, -1], [-1, 0, 0], [0, 0, 0], [0, 0, -1]],
  [[-1, -1, 0], [0, -1, 0], [0, 0, 0], [-1, 0, 0]]
];
function decodeBase64(text) {
  if (typeof atob === "function") {
    const raw = atob(text);
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
    return out;
  }
  const buffer = globalThis.Buffer;
  if (!buffer) throw new Error("no base64 decoder available");
  return buffer.from(text, "base64");
}
function decodeSurfaces(base64, nodes) {
  const stream = decodeBase64(base64);
  let at = 0;
  const readVarint = () => {
    let value = 0;
    let shift = 1;
    for (; ; ) {
      const byte = stream[at];
      at += 1;
      value += (byte & 127) * shift;
      if ((byte & 128) === 0) return value;
      shift *= 128;
    }
  };
  const surfaces = nodes.map((meta) => {
    const n = meta.vertexCount;
    const cell = meta.cellMillimetres / 1e3;
    const [dx, dy, dz] = meta.dims;
    const cellsAt = at;
    const linear = new Float64Array(n);
    let previous = 0;
    for (let i = 0; i < n; i += 1) {
      const raw = readVarint();
      previous += raw % 2 === 0 ? raw / 2 : -(raw + 1) / 2;
      linear[i] = previous;
    }
    if (at - cellsAt !== meta.bytes.cells) {
      throw new Error(`node ${meta.node}: cell section ${at - cellsAt} bytes, expected ${meta.bytes.cells}`);
    }
    if (meta.bytes.offsets !== n * 3 || meta.bytes.colours !== n * 3 || meta.bytes.edges !== n * 2) {
      throw new Error(`node ${meta.node}: section sizes disagree with the vertex count`);
    }
    const offsets = stream.subarray(at, at + n * 3);
    at += n * 3;
    const colour = stream.slice(at, at + n * 3);
    at += n * 3;
    const edgeLo = stream.subarray(at, at + n * 2);
    at += n * 2;
    const position = new Float32Array(n * 3);
    const vertexAt = /* @__PURE__ */ new Map();
    for (let i = 0; i < n; i += 1) {
      const value = linear[i];
      const k = value % dz;
      const j = Math.floor(value / dz) % dy;
      const iCell = Math.floor(value / (dz * dy));
      position[3 * i] = meta.origin[0] + (iCell + offsets[3 * i] / 255) * cell;
      position[3 * i + 1] = meta.origin[1] + (j + offsets[3 * i + 1] / 255) * cell;
      position[3 * i + 2] = meta.origin[2] + (k + offsets[3 * i + 2] / 255) * cell;
      vertexAt.set(value, i);
    }
    const indices = [];
    const pushQuad = (corner, reversed, rotation) => {
      const seq = reversed ? [...corner].reverse() : corner;
      const q = [seq[rotation], seq[(rotation + 1) % 4], seq[(rotation + 2) % 4], seq[(rotation + 3) % 4]];
      indices.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    };
    for (let i = 0; i < n; i += 1) {
      const bits = edgeLo[2 * i] | edgeLo[2 * i + 1] << 8;
      if (bits === 0) continue;
      const value = linear[i];
      const k = value % dz;
      const j = Math.floor(value / dz) % dy;
      const iCell = Math.floor(value / (dz * dy));
      for (let axis = 0; axis < 3; axis += 1) {
        const nibble = bits >> 4 * axis & 15;
        if ((nibble & 1) === 0) continue;
        const corner = [];
        let complete = true;
        for (const [di, dj, dk] of QUAD_NEIGHBOURS[axis]) {
          const ni = iCell + di;
          const nj = j + dj;
          const nk = k + dk;
          if (nj < 0 || nj >= dy || nk < 0 || nk >= dz || ni < 0 || ni >= dx) {
            complete = false;
            break;
          }
          const found = vertexAt.get((ni * dy + nj) * dz + nk);
          if (found === void 0) {
            complete = false;
            break;
          }
          corner.push(found);
        }
        if (!complete) continue;
        pushQuad(corner, (nibble & 2) !== 0, nibble >> 2);
      }
    }
    const exceptionsAt = at;
    const exceptionCount = readVarint();
    for (let q = 0; q < exceptionCount; q += 1) {
      const a = readVarint();
      const b = readVarint();
      const c = readVarint();
      const d = readVarint();
      pushQuad([a, b, c, d], false, 0);
    }
    if (at - exceptionsAt !== meta.bytes.exceptions) {
      throw new Error(`node ${meta.node}: exception section ${at - exceptionsAt} bytes, expected ${meta.bytes.exceptions}`);
    }
    if (exceptionCount !== meta.exceptionQuads) {
      throw new Error(`node ${meta.node}: ${exceptionCount} exception quads, expected ${meta.exceptionQuads}`);
    }
    return {
      node: meta.node,
      region: meta.region,
      material: meta.material ?? null,
      cellMillimetres: meta.cellMillimetres,
      position,
      colour,
      index: new Uint32Array(indices)
    };
  });
  if (at !== stream.length) {
    throw new Error(`encoded surfaces: consumed ${at} of ${stream.length} bytes`);
  }
  return surfaces;
}
export {
  decodeSurfaces
};
