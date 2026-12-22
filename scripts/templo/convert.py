"""Conversão offline do recorte musical; Python 3.14, sem bpy ou scripts do arquivo."""
from collections import Counter, defaultdict
import hashlib
import json
import math
from pathlib import Path
import struct
import sys

from blend import Blend
from glb import Geometry, save

OUT = Path(__file__).resolve().parents[2] / 'public/templo'
SHA = '5d6ad98df09cf31da8e4645586278c7db56ca5c900f6dd56af7afcd3b913de6c'


def inventory(b):
    g = b.get
    scene, = [a for a in b.objects('SC') if b.name(a).startswith('04 ')]
    root = g(scene, 'master_collection')
    groups = {}

    def visit(c, key):
        groups[key] = [g(link, 'ob') for link in b.chain(g(c, 'gobject.first'))]
        for link in b.chain(g(c, 'children.first')):
            child = g(link, 'collection')
            visit(child, b.name(child).split()[0])
    visit(root, 'root')
    return b.name(scene), groups


def axes(p):
    x, y, z = p
    return x, z, -y


def geometry(b, obj, layer, chair=False):
    g = b.get
    mesh = g(obj, 'data')
    attrs = dict(b.attributes(mesh))
    verts = list(struct.iter_unpack('<3f', attrs['position']))
    corners = attrs['.corner_vert'].cast('i')
    offsets = b.raw(g(mesh, 'poly_offset_indices')).cast('i')
    assert len(verts) == g(mesh, 'totvert', 'i') and len(corners) == offsets[-1]
    assert len(offsets) == g(mesh, 'totpoly', 'i')+1
    materials = [v for v, in struct.iter_unpack('<Q', b.raw(g(mesh, 'mat')))]
    palette = [tuple(round(255*max(0, min(1, g(v, k, 'f')))) for k in 'rgb') for v in materials]
    slots = attrs.get('material_index', memoryview(bytes(4))).cast('i')
    assert len(slots) in (1, len(offsets)-1)
    if not chair:
        assert not g(obj, 'parent') and g(obj, 'rot', '3f') == (0, 0, 0)
        loc, scale = g(obj, 'loc', '3f'), g(obj, 'size', '3f')
        verts = [tuple(x*s+t for x, s, t in zip(p, scale, loc)) for p in verts]
    elif g(obj, 'parent'):
        # Articulação no espaço local da estrutura da poltrona.
        angle, ry, rz = g(obj, 'rot', '3f')
        assert ry == rz == 0 and g(obj, 'size', '3f') == (1, 1, 1)
        dx, dy, dz = g(obj, 'loc', '3f')
        c, s = math.cos(angle), math.sin(angle)
        verts = [(x+dx, y*c-z*s+dy, y*s+z*c+dz) for x, y, z in verts]
    for i, (start, end) in enumerate(zip(offsets, offsets[1:])):
        slot = slots[i if len(slots)>1 else 0]
        if chair and slot not in (0, 3, 9, 11):
            continue  # dispensar costura, parafusos, bolsos e filetes no LOD
        pts = [axes(verts[j]) for j in corners[start:end]]
        target = layer
        if layer == 'Piso' and min(p[1] for p in pts) > 4:
            target = 'Varanda'
        if layer == 'Paredes':
            if i >= 178:
                target = 'Telhado'
            elif i in (32, 33):
                target = 'Varanda'
            elif min(p[2] for p in pts) > 24:
                target = 'Fundo'
        yield target, pts, palette[slot]


def architecture(b, groups):
    layers = defaultdict(Geometry)
    sources = defaultdict(list)
    roots = {'Floor.003':'Piso', 'Shell':'Paredes', 'Screen.003':'Telao', 'Rail':'Vidro',
             'Acoustics':'Acustica', 'Ductwork':'Dutos'}
    collections = {'01':'Circulacao', '04':'Musical', '17':'Varanda', '17A':'Varanda',
                   '21':'Fundo', '22':'Escadas', '23':'Palco', 'Painel':'Painel'}
    for key in ['root', *collections]:
        for a in groups[key]:
            name = b.name(a)
            if b.get(a, 'type', 'h') != 1 or b.get(a, 'parent'):
                continue
            if key == 'root' and name not in roots:
                continue
            if key == '21' and not name.startswith(('Portas', 'Fundo', 'Sob o mezanino')):
                continue
            if key == '17A' and not name.startswith(('Escadas', 'Corrimão', 'Fundo alto')):
                continue
            layer = roots[name] if key == 'root' else collections[key]
            if name.startswith('Circo • cobertura'):
                layer = 'Cobertura'
            if name.startswith('Lambri'):
                layer = 'Lambri'
            if name.startswith('Fundo alto'):
                layer = 'Fundo'
            for target, pts, color in geometry(b, a, layer):
                if name not in sources[target]:
                    sources[target].append(name)
                layers[target].face(pts, color)
    stats = save(OUT/'arquitetura.glb', layers)
    for key in stats:
        stats[key]['sources'] = sources[key]
    return stats


def seating(b, groups):
    g = b.get
    children = {g(a, 'parent'):a for a in groups['Assentos']}
    seats, models, representatives = [], {}, {}
    for obj in groups['Seats']:
        name = b.name(obj)
        sector, row, number = name.split('-')
        ident = f'{sector}-{int(row)*100+int(number)}'
        assert not g(obj, 'parent') and not g(obj, 'constraints.first') and not g(obj, 'adt')
        assert g(obj, 'rotmode', 'h') == 1 and g(obj, 'rot', '3f')[:2] == (0, 0)
        assert g(obj, 'dloc', '3f') == g(obj, 'drot', '3f') == (0, 0, 0)
        assert g(obj, 'dscale', '3f') == (1, 1, 1)
        props = {g(v, 'name', 'str'):g(v, 'data.val', 'i') for v in
                 b.chain(g(g(obj, 'id.properties'), 'data.group.first'))}
        assert props['Capacidade'] == 1
        area = 'frente' if sector <= 'D' else 'fundo' if sector <= 'J' else 'mezanino'
        model = None
        if props.get('wheelchairSpace'):
            assert not g(obj, 'data') and obj not in children
            kind = 'cadeirante'
        else:
            child = children[obj]
            kind = 'ampla' if props['Poltrona ampla'] else 'individual'
            model = 'Ampla' if kind == 'ampla' else 'Grafite' if area == 'mezanino' else 'Indigo'
            if g(child, 'rot', '3f')[0]:
                model += 'Aberta'
            if model not in models:
                models[model] = Geometry(.052)
                representatives[model] = name
                for part in (obj, child):
                    for _, pts, color in geometry(b, part, model, True):
                        models[model].face(pts, color)
        seats.append(dict(id=ident, source=name, sector=sector, row=int(row), number=int(number),
                          area=area, kind=kind, mesh=model, position=axes(g(obj, 'loc', '3f')),
                          yaw=g(obj, 'rot', '3f')[2], scale=[g(obj, 'size', '3f')[i] for i in (0,2,1)]))
    seats.sort(key=lambda s:(s['sector'], s['row'], s['number']))
    stats = save(OUT/'poltronas.glb', models)
    for key in stats:
        stats[key]['source'] = representatives[key]
    return seats, stats


def main(path):
    assert hashlib.sha256(path.read_bytes()).hexdigest() == SHA
    b = Blend(path)
    scene, groups = inventory(b)
    OUT.mkdir(parents=True, exist_ok=True)
    layers = architecture(b, groups)
    seats, models = seating(b, groups)
    counts = {k:Counter(s[k] for s in seats) for k in ('sector','kind','area')}
    doc = dict(version=1, scene=scene, sha256=SHA, counts=counts, architecture=layers,
               models=models, seats=seats)
    (OUT/'manifesto.json').write_text(json.dumps(doc, ensure_ascii=False, allow_nan=False,
                                                separators=(',', ':')), encoding='utf8')
    print(scene, counts)
    print('Triângulos:', {k:v['triangles'] for k,v in (layers | models).items()})


if __name__ == '__main__':
    main(Path(sys.argv[1]))
