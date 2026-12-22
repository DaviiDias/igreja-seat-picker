"""GLB 2.0 estático: uma primitiva indexada por camada, albedo linear por vértice."""
from collections import defaultdict
import json
import struct


def pad(data, fill=b'\0'):
    return data + fill * (-len(data) % 4)


class Geometry:
    def __init__(self, step=0):
        self.step = step
        self.points = defaultdict(list)
        self.faces = []
        self.seen = set()

    def face(self, points, color):
        keys = []
        for p in points:
            key = tuple(round(v/self.step) for v in p) if self.step else p
            self.points[key].append(p)
            if key not in keys:
                keys.append(key)
        for i in range(2, len(keys)):
            tri = (keys[0], keys[i-1], keys[i])
            signature = frozenset(tri)
            if signature not in self.seen:
                self.faces.append((tri, color))
                self.seen.add(signature)

    def buffers(self):
        centers = {k: tuple(sum(axis)/len(axis) for axis in zip(*pts)) for k, pts in self.points.items()}
        vertices, indices = {}, []
        for tri, color in self.faces:
            for k in tri:
                indices.append(vertices.setdefault((centers[k], color), len(vertices)))
        return list(vertices), indices


def save(path, groups):
    binary = bytearray()
    views, accessors, nodes, meshes, materials = [], [], [], [], []
    stats = {}

    def add(data, count, component, kind, **extra):
        views.append(dict(buffer=0, byteOffset=len(binary), byteLength=len(data),
                          target=34963 if kind == 'SCALAR' else 34962))
        binary.extend(pad(data))
        accessors.append(dict(bufferView=len(views)-1, componentType=component,
                              count=count, type=kind, **extra))
        return len(accessors)-1

    for name, geometry in groups.items():
        vertices, idx = geometry.buffers()
        pos = b''.join(struct.pack('<3f', *p) for p, _ in vertices)
        axes = list(zip(*struct.iter_unpack('<3f', pos)))
        bounds = dict(min=list(map(min, axes)), max=list(map(max, axes)))
        colors = b''.join(struct.pack('<4B', *rgb, 255) for _, rgb in vertices)
        size = len(vertices)
        wide = size >= 65535
        attributes = dict(POSITION=add(pos, size, 5126, 'VEC3', **bounds),
                          COLOR_0=add(colors, size, 5121, 'VEC4', normalized=True))
        data = struct.pack(f'<{len(idx)}{"I" if wide else "H"}', *idx)
        indices = add(data, len(idx), 5125 if wide else 5123, 'SCALAR')
        mat = dict(name=name, doubleSided=True, pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=.83))
        if name == 'Vidro':
            mat.update(alphaMode='BLEND')
            mat['pbrMetallicRoughness']['baseColorFactor'] = [1, 1, 1, .18]
        if name == 'Telao':
            mat['emissiveFactor'] = [.18, .16, .13]
        materials.append(mat)
        nodes.append(dict(name=name, mesh=len(meshes)))
        meshes.append(dict(name=name, primitives=[dict(attributes=attributes, indices=indices, material=len(meshes))]))
        stats[name] = dict(triangles=len(idx)//3, **bounds)
    doc = dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=list(range(len(nodes))))],
               nodes=nodes, meshes=meshes, materials=materials, buffers=[dict(byteLength=len(binary))],
               bufferViews=views, accessors=accessors)
    header = pad(json.dumps(doc, separators=(',', ':')).encode(), b' ')
    path.write_bytes(struct.pack('<4sIII4s', b'glTF', 2, 28+len(header)+len(binary), len(header), b'JSON')
                     + header + struct.pack('<I4s', len(binary), b'BIN\0') + binary)
    return stats
