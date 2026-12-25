"""Packs the finder for the phone: kit.py <network.onnx or its parts...> <ort .wasm> <out folder>. Gzip, cut in pieces of 6 MB at most, so a weak connection only repeats one piece.
Prints the KIT line for apps/owner/src/lib/kit.web.ts. A changed kit goes in a NEW folder (kit-2): installed APKs keep asking for the old one."""
import gzip, os, sys
*net, wasm, out = sys.argv[1:]
os.makedirs(out, exist_ok=True)
for name, files in (('net', net), ('run', [wasm])):
    raw = b''.join(open(f, 'rb').read() for f in files); z = gzip.compress(raw, 9, mtime=0); n = -(-len(z) // 6_000_000); step = -(-len(z) // n); sizes = []
    for i in range(n):
        p = z[i * step:(i + 1) * step]; sizes.append(len(p)); open(f'{out}/{name}-{i}.bin', 'wb').write(p)
    print(f"  {name}: {{ raw: {len(raw)}, parts: {sizes} }},")
