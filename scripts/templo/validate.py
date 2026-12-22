"""Verificação independente dos buffers GLB e confronto com os objetos SDNA."""
from collections import Counter
import hashlib
import json
import math
from pathlib import Path
import re
import struct
import sys

from blend import Blend
from convert import OUT, SHA


def check_glb(filename, expected):
    raw = (OUT/filename).read_bytes()
    magic, version, total, length, tag = struct.unpack_from('<4sIII4s', raw)
    assert (magic, version, total, tag) == (b'glTF', 2, len(raw), b'JSON') and length%4 == 0
    doc = json.loads(raw[20:20+length])
    size, tag = struct.unpack_from('<I4s', raw, 20+length)
    binary = raw[28+length:]
    assert size == len(binary) and size%4 == 0 and tag == b'BIN\0'
    assert doc['buffers'] == [{'byteLength':size}] and doc['asset']['version'] == '2.0'
    assert doc['scenes'][doc['scene']]['nodes'] == list(range(len(expected)))
    assert {node['name'] for node in doc['nodes']} == set(expected)

    def read(index, kind, components):
        acc = doc['accessors'][index]
        view = doc['bufferViews'][acc['bufferView']]
        start, length = view['byteOffset'], view['byteLength']
        assert view['buffer'] == 0 and start%4 == 0 and start+length <= size
        assert acc['type'] == kind and acc['componentType'] in components
        fmt = {5126:'<3f', 5121:'<4B', 5123:'<H', 5125:'<I'}[acc['componentType']]
        assert length == acc['count']*struct.calcsize(fmt) > 0
        return list(struct.iter_unpack(fmt, binary[start:start+length]))

    triangles = 0
    for node in doc['nodes']:
        name = node['name']
        prim, = doc['meshes'][node['mesh']]['primitives']
        assert doc['materials'][prim['material']]['name'] == name
        pos = prim['attributes']['POSITION']
        color = prim['attributes']['COLOR_0']
        verts = read(pos, 'VEC3', {5126})
        assert all(math.isfinite(x) for v in verts for x in v)
        assert doc['accessors'][color]['normalized'] and len(read(color, 'VEC4', {5121})) == len(verts)
        for label, op in [('min',min), ('max',max)]:
            assert list(map(op, zip(*verts))) == doc['accessors'][pos][label] == expected[name][label]
        idx = [v for v, in read(prim['indices'], 'SCALAR', {5123,5125})]
        assert set(idx) == set(range(len(verts))) and len(idx) == 3*expected[name]['triangles']
        assert all(len(set(idx[i:i+3])) == 3 for i in range(0,len(idx),3))
        triangles += len(idx)//3
    print('PASS', filename, len(raw), 'bytes', len(expected), 'meshes', triangles, 'triangles')


def validate(path):
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    manifest = (OUT/'manifesto.json').read_bytes()
    doc = json.loads(manifest)
    assert digest == SHA == doc['sha256']
    print('PASS SHA256', digest, path.stat().st_size, 'bytes')
    assert {'Piso','Paredes','Varanda','Palco','Telao','Circulacao','Escadas','Musical'} <= doc['architecture'].keys()
    check_glb('arquitetura.glb', doc['architecture'])
    check_glb('poltronas.glb', doc['models'])
    b = Blend(path)
    g = b.get
    scene, = [a for a in b.objects('SC') if 'O Rei do Meu Nariz' in b.name(a)]
    assert doc['scene'] == b.name(scene) and g(scene, 'unit.scale_length','f') == 1
    root = g(scene, 'master_collection')
    collections = [g(a,'collection') for a in b.chain(g(root,'children.first'))]
    collection, = [c for c in collections if b.name(c) == 'Seats']
    linked = {g(a,'ob') for a in b.chain(g(collection,'gobject.first'))}
    all_ids = {b.name(a):a for a in b.objects('OB') if re.fullmatch(r'[A-O]-\d+-\d+',b.name(a))}
    assert set(all_ids.values()) == linked
    prototypes = [a for a in b.objects('OB') if b.name(a).startswith('proto_seat')]
    assert len(prototypes) == 2 and not linked.intersection(prototypes)
    children = [a for a in b.objects('OB') if b.name(a).startswith('Assento   •')]
    parents = {g(a,'parent'):a for a in children}
    assert len(parents) == len(children) == 1026
    seats = doc['seats']
    assert len(seats) == len({s['id'] for s in seats}) == 1029
    assert set(all_ids) == {s['source'] for s in seats}
    counts = Counter()
    for s in seats:
        obj = all_ids[s['source']]
        assert s['source'] == f"{s['sector']}-{s['row']}-{s['number']}"
        assert s['id'] == f"{s['sector']}-{s['row']}{s['number']:02d}"
        assert not g(obj,'parent') and not g(obj,'restrictflag','b')
        x, y, z = g(obj,'loc','3f')
        assert s['position'] == [x,z,-y] and g(obj,'rot','3f') == (0,0,s['yaw'])
        sx, sy, sz = g(obj,'size','3f')
        assert s['scale'] == [sx,sz,sy] and min(s['scale'])>0
        assert (z>4) == (s['area']=='mezanino')
        if obj in parents:
            child = parents[obj]
            assert g(child,'parentinv','16f') == tuple(int(i%5==0) for i in range(16))
            mesh = b.name(g(child,'data'))
            assert ('ampla' in mesh) == (s['kind']=='ampla')
            assert ('grafite' in mesh) == (s['area']=='mezanino')
            assert s['mesh'] in doc['models'] and s['mesh'].endswith('Aberta') == (g(child,'rot','3f')[0]<0)
            counts[s['mesh']] += 1
        else:
            assert not g(obj,'type','h') and s['mesh'] is None and s['kind']=='cadeirante'
    assert {s['id'] for s in seats if not s['mesh']} == {'I-907','I-908','I-909'}
    assert {s['id'] for s in seats if s['kind']=='ampla'} == {'F-109','G-101','H-108','I-101'}
    assert [s['id'] for s in seats if s['source']=='H-1-8'] == ['H-108']
    assert all(Counter(s[k] for s in seats)==v for k,v in doc['counts'].items())
    print('PASS manifesto.json',len(manifest),'bytes',len(linked),'IDs',len(children),'chairs',counts)
    print('PASS H-1-8 -> H-108; I-907/908/909 sem malha; 2 protótipos excluídos')
    print('PASS instanced triangles',sum(n*doc['models'][k]['triangles'] for k,n in counts.items()))


if __name__ == '__main__':
    validate(Path(sys.argv[1]))
