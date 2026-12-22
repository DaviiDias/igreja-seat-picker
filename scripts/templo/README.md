# Templo — contrato de carregamento v1

Recorte estático da cena `04   •   Musical   |   O Rei do Meu Nariz`, não da cena inicial House. Fonte local Tambore - V6.blend (Blender 5.2, SHA-256 no manifesto). Sem upload, bpy ou avaliação de scripts. Na raiz do projeto, Python 3.14 sem `-O`, somente biblioteca padrão:

```sh
python -B -X utf8 scripts/templo/convert.py '/caminho/Tambore - V6.blend'
python -B -X utf8 scripts/templo/validate.py '/caminho/Tambore - V6.blend'
```

O conversor verifica o hash: nomes, offsets DNA e a separação de faces de Shell são específicos desta revisão. Não usar com outro arquivo.

## Three.js

Resolver `templo/` contra a BASE_URL do site; carregar `manifesto.json` via fetch, `arquitetura.glb` e `poltronas.glb` via GLTFLoader. GLB 2.0 sem dependências externas ou decoders. Adicionar **somente** a cena da arquitetura. Nós Mesh diretos, transformações identidade. Materiais PBR foscos, dupla face, albedo linear em COLOR_0 normalizado (preservar vertexColors), sem NORMAL, usar flatShading como no GLTFLoader. Iluminar com hemisférica e direcional. Vidro translúcido, Telao com emissão base; sem vídeo/UV. Para aplicar conteúdo novo ao telão, usar plano frontal +Z de 6,8 × 3,4 m em [0,3.27,-6.45]; considere as estrelas do nó Musical à frente.

Metros, mão direita, +Y para cima, +X direita olhando do público, palco em −Z. Eixos já convertidos de Blender (x,y,z) → (x,z,−y). `position` é o pivô no piso, `yaw` radianos em torno de +Y (frente local −Z), `scale` XYZ local **sem** inversão de sinal. Não recentralizar malhas ou aplicar rotação extra. Exemplo, com `chairs` = gltf.scene de poltronas:

```js
for (const name of Object.keys(manifest.models)) {
  const rows = manifest.seats.filter(s => s.mesh === name);
  const template = chairs.getObjectByName(name);
  const batch = new THREE.InstancedMesh(template.geometry, template.material, rows.length);
  const tmp = new THREE.Object3D();
  rows.forEach((s, i) => {
    tmp.position.fromArray(s.position);
    tmp.rotation.set(0, s.yaw, 0);
    tmp.scale.fromArray(s.scale);
    tmp.updateMatrix();
    batch.setMatrixAt(i, tmp.matrix);
  });
  batch.instanceMatrix.needsUpdate = true;
  batch.computeBoundingSphere();
  batch.userData.rows = rows; // raycast: hit.object.userData.rows[hit.instanceId]
  scene.add(batch);
}
```

Cinco lotes, 1.560.393 triângulos instanciados. Indigo 823, IndigoAberta 79, Grafite 106, GrafiteAberta 14, Ampla 4. Aberta = basculante a −75°, demais recolhidas. Para recorte por andar, filtrar `rows` antes de instanciar. Tratar `mesh:null` com hit area/indicador acessível separado, nunca inserir cadeira. Não inferir disponibilidade comercial.

## Inventário e exceções

`seats[]`: source é nome OB na coleção Seats; id = setor + hífen + fila decimal + número de dois dígitos (`H-1-8` → `H-108`, `E-10-1` → `E-1001`); sector, row e number já separados. 1.029 posições únicas de capacidade unitária, 1.026 poltronas com filho articulado e três empties `wheelchairSpace` I-907, I-908, I-909. kind: 1.022 individual, 4 ampla (F-109, G-101, H-108, I-101), 3 cadeirante. A coleção inclui descontinuidades: não preencher lacunas. `proto_seat` e `proto_seat_wide` fora de Seats, ocultos e excluídos. Não contar filhos ou envelopes.

`area`: frente A–D 87 cada (348); fundo E 101, F 115, G 73, H 64, I 105, J 103 (561); mezanino K 20, L 24, M 32, N 24, O 20 (120). Sem troca de andar. H-108 é ampla apesar do nome de malha Apoio no declive; propriedade da poltrona e filho confirmam. Posição [5.654332,0.434,12.966187], yaw 0.258123. Os modelos grafite são do mezanino.

## Câmera, bounds e visibilidade

`architecture` e `models` indexam nomes exatos, `min`/`max` XYZ e `triangles`, com fontes OB (modelos em espaço local). Arquitetura 133.254 triângulos. O Piso original extrapola a sala até X ±43 e Z 34,55; não enquadrar por ele. Sala útil aprox. [−23.67,0,−10.02] a [23.67,9.73,24.95]; pivôs [−21.859,0,−0.116] a [21.374,5.8,24.326]. Palco Y até 1,16; centro do telão [0,3.27,−6.46].

- Visão de escolha: ocultar `Telhado`, `Dutos`, `Cobertura` (lona do circo), `Fundo`, `Lambri` antes de exibir. Ortográfica sugerida [0,44,34] mirando [0,1,8], largura mínima 50 m, altura mínima 38 m, ajustar ao aspecto sem cortar, near 0,1 far 150. Separar andares: no térreo ocultar `Varanda`, `Vidro` e instâncias K–O; no mezanino mostrar ambos e K–O. Há sobreposição física da varanda sobre o fundo. Não deslocar instâncias no mundo para compensar.
- `Piso`, `Circulacao`, `Paredes`, `Acustica`, `Escadas`, `Palco`, `Painel`, `Telao`, `Musical` compõem o restante. `Fundo` inclui parede posterior e acessórios; `Varanda` inclui laje, degraus e corrimão. Em vista interna restaurar camadas conforme a linha de visão. Referências originais: Auditorio - vista geral [0,4.05,18.1], inclinação −10,64°, lente 17,69 mm; Vista H-1-8 [5.3439,1.594,13.123], inclinação +3,86°, yaw 0,3062, lente 18 mm. A câmera artística não é o pivô da poltrona.

## Fidelidade e limites

Geometria extraída de position, .corner_vert e offsets de polígonos; triangulação em leque, índices soldados e camadas agrupadas. Cores difusas dos slots de material, sem redes de shaders, texturas, iluminação original, modificadores ou animação. Seleção arquitetônica, não exportação integral de objetos secundários (instrumentos, equipamentos, cabine, rig, textos, adereços menores). Poltronas: LOD por agrupamento espacial de 5,2 cm com centro médio, estrutura e assento filho reais; variantes menores de tecido/apoio nivelado compartilham representante, sem costuras, bolsos e ferragens finas. Transformações dos pais preservadas integralmente. Não é levantamento métrico nem garantia de visibilidade do evento.
