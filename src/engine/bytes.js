// Small byte reader and writer for the machine formats.

export class Reader {
  /** @param {Uint8Array} bytes */
  constructor(bytes) {
    this.b = bytes;
    this.p = 0;
    this.v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }
  get left() { return this.b.length - this.p; }
  seek(p) { this.p = p; }
  skip(n) { this.p += n; }
  u8() { return this.p < this.b.length ? this.b[this.p++] : null; }
  s8() { const v = this.u8(); return v == null ? null : (v > 127 ? v - 256 : v); }
  u16le() { if (this.left < 2) return null; const v = this.v.getUint16(this.p, true); this.p += 2; return v; }
  u16be() { if (this.left < 2) return null; const v = this.v.getUint16(this.p, false); this.p += 2; return v; }
  u24le() { if (this.left < 3) return null; const v = this.b[this.p] | (this.b[this.p + 1] << 8) | (this.b[this.p + 2] << 16); this.p += 3; return v; }
  u24be() { if (this.left < 3) return null; const v = (this.b[this.p] << 16) | (this.b[this.p + 1] << 8) | this.b[this.p + 2]; this.p += 3; return v; }
  u32le() { if (this.left < 4) return null; const v = this.v.getUint32(this.p, true); this.p += 4; return v; }
  u32be() { if (this.left < 4) return null; const v = this.v.getUint32(this.p, false); this.p += 4; return v; }
  s32le() { if (this.left < 4) return null; const v = this.v.getInt32(this.p, true); this.p += 4; return v; }
  s32be() { if (this.left < 4) return null; const v = this.v.getInt32(this.p, false); this.p += 4; return v; }
  bytes(n) { const out = this.b.subarray(this.p, this.p + n); this.p += n; return out; }
  ascii(n) { let s = ""; for (const c of this.bytes(n)) s += String.fromCharCode(c); return s; }
}

export class Writer {
  constructor(size = 1 << 16) {
    this.b = new Uint8Array(size);
    this.p = 0;
    this.len = 0;
  }
  ensure(n) {
    if (this.p + n <= this.b.length) return;
    let size = this.b.length * 2;
    while (size < this.p + n) size *= 2;
    const nb = new Uint8Array(size);
    nb.set(this.b);
    this.b = nb;
  }
  tell() { return this.p; }
  seek(p) { this.p = p; }
  done() { if (this.p > this.len) this.len = this.p; }
  u8(v) { this.ensure(1); this.b[this.p++] = v & 255; this.done(); }
  raw(arr) { this.ensure(arr.length); this.b.set(arr, this.p); this.p += arr.length; this.done(); }
  u16le(v) { this.u8(v); this.u8(v >> 8); }
  u16be(v) { this.u8(v >> 8); this.u8(v); }
  u24le(v) { this.u8(v); this.u8(v >> 8); this.u8(v >> 16); }
  u24be(v) { this.u8(v >> 16); this.u8(v >> 8); this.u8(v); }
  u32le(v) { this.u8(v); this.u8(v >> 8); this.u8(v >> 16); this.u8(v >> 24); }
  u32be(v) { this.u8(v >> 24); this.u8(v >> 16); this.u8(v >> 8); this.u8(v); }
  f32le(v) { const t = new DataView(new ArrayBuffer(4)); t.setFloat32(0, v, true); this.raw(new Uint8Array(t.buffer)); }
  /** Latin-1 / ASCII text; anything above 0x7F becomes "?" so headers stay ASCII. */
  ascii(s) { for (const ch of s) this.u8(ch.charCodeAt(0) < 128 ? ch.charCodeAt(0) : 63); }
  utf8(s) { this.raw(new TextEncoder().encode(s)); }
  utf16be(s) { for (let i = 0; i < s.length; i++) this.u16be(s.charCodeAt(i)); }
  result() { return this.b.slice(0, this.len); }
}
