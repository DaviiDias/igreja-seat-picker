"""Leitor estático limitado ao DNA do arquivo 5.2; nunca executa conteúdo da cena."""
import compression.zstd
import math
import re
import struct


class Blend:
    def __init__(self, path):
        with compression.zstd.open(path) as stream:
            b = stream.read()
        assert b.startswith(b'BLENDER17-01v0502')
        self.blocks = {}
        # O Blender reutiliza endereços temporários de DATA entre IDs.
        self.local = {}
        i = 17
        while i < len(b):
            code, schema, addr, size, count = struct.unpack_from('<4sIQQQ', b, i)
            i += 32
            self.blocks[addr] = (code.rstrip(b'\0').decode(), memoryview(b)[i:i+size], count, schema)
            if code != b'DATA':
                owner = addr
            elif owner in self.blocks and self.blocks[owner][0] == 'ME':
                self.local.setdefault(owner, {})[addr] = self.blocks[addr][1]
            if code == b'DNA1':
                dna = b[i:i+size]
            i += size
        assert i == len(b) and dna.startswith(b'SDNANAME')
        i = 8

        def take(fmt):
            nonlocal i
            data = struct.unpack_from('<'+fmt, dna, i)
            i += struct.calcsize('<'+fmt)
            return data

        def strings():
            nonlocal i
            out = []
            for _ in range(take('I')[0]):
                end = dna.index(0, i)
                out.append(dna[i:end].decode())
                i = end+1
            i = (i+3) & ~3
            return out

        names = strings()
        assert take('4s')[0] == b'TYPE'
        types = strings()
        assert take('4s')[0] == b'TLEN'
        lengths = take(f'{len(types)}H')
        self.length = dict(zip(types, lengths))
        i = (i+3) & ~3
        assert take('4s')[0] == b'STRC'
        self.fields = {}
        for _ in range(take('I')[0]):
            t, n = take('HH')
            fields = self.fields[types[t]] = {}
            offset = 0
            for _ in range(n):
                ft, fn = take('HH')
                name = names[fn]
                size = 8 if '*' in name else lengths[ft]
                size *= math.prod(map(int, re.findall(r'\[(\d+)\]', name)))
                fields[name.split('[')[0].lstrip('*')] = (offset, types[ft], size)
                offset += size
        self.types = list(self.fields)

    def raw(self, addr):
        return self.blocks[addr][1]

    def objects(self, code):
        return [a for a, v in self.blocks.items() if v[0] == code]

    def get(self, addr, path, fmt='Q', typ=None, index=0):
        typ = typ or self.types[self.blocks[addr][3]]
        off = index*self.length[typ]
        for key in path.split('.'):
            delta, typ, size = self.fields[typ][key]
            off += delta
        if fmt == 'str':
            return bytes(self.raw(addr)[off:off+size]).split(b'\0')[0].decode()
        assert struct.calcsize('<'+fmt) <= size, (path, size)
        vals = struct.unpack_from('<'+fmt, self.raw(addr), off)
        return vals[0] if len(vals) == 1 else vals

    def name(self, addr):
        return self.get(addr, 'id.name', 'str')[2:]

    def attributes(self, mesh):
        block = self.get(mesh, 'attribute_storage.dna_attributes')
        data = self.local[mesh]
        assert len(data[block]) == self.get(mesh, 'attribute_storage.dna_attributes_num', 'i')*24
        for key, array in struct.iter_unpack('<Q8xQ', data[block]):
            ptr, = struct.unpack_from('<Q', data[array])
            yield bytes(data[key]).rstrip(b'\0').decode(), data.get(ptr, self.blocks[ptr][1])

    def chain(self, addr):
        while addr:
            yield addr
            addr = struct.unpack_from('<Q', self.raw(addr))[0]
