"""Складає набір: python3 merge.py ВИХІД назва=файл… (boot, table, menu, meshtas, meshcore, rnode, skaner). Перевіряє, що кожна частина влізла у свій розділ."""
import sys, pathlib, hashlib, struct
H = pathlib.Path(__file__).resolve().parent; out = pathlib.Path(sys.argv[1]); F = {a.split('=', 1)[0]: pathlib.Path(a.split('=', 1)[1]).read_bytes() for a in sys.argv[2:]}
P = {}
for l in (H / 'partitions.csv').read_text(encoding='utf-8').splitlines():
    if l.strip() and l[0] != '#': n, t, s, o, z = [x.strip() for x in l.split(',')][:5]; P[n] = (t, int(o, 16), int(z, 16))
end = P['fs_mc'][1]; img = bytearray(b'\xff' * end)
def put(off, b, size, n):
    assert len(b) <= size, f'{n}: {len(b)} байтів не влазить у {size}'
    img[off:off + len(b)] = b; print(f'{n:9} 0x{off:06X} {len(b):8} із {size:8}  вільно {size - len(b)}')
put(0, F['boot'], 0x8000, 'boot'); put(0x8000, F['table'], 0x1000, 'table')
t = F['table']; got = {}
for i in range(0, 0xC00, 32):
    if t[i:i + 2] != b'\xaa\x50': break
    o, z = struct.unpack('<II', t[i + 4:i + 12]); got[t[i + 12:i + 28].rstrip(b'\0').decode()] = (o, z)
assert got == {k: v[1:] for k, v in P.items()}, 'таблиця розділів не та'
for n in ('menu', 'meshtas', 'meshcore', 'rnode', 'skaner'):
    b = F[n]; assert b[0] == 0xE9 and struct.unpack('<H', b[12:14])[0] == 9 and b[32:36] == bytes.fromhex('3254cdab'), n + ': це не програма ESP32-S3'
    put(P[n][1], b, P[n][2], n)
out.parent.mkdir(parents=True, exist_ok=True); s = str(out)
for x, b in (('-merged.bin', img), ('-head.bin', img[:0x9000]), ('-apps.bin', img[0xE000:])): pathlib.Path(s + x).write_bytes(b); print(hashlib.sha256(b).hexdigest(), s + x)
