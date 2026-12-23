# Assets

Os arquivos desta pasta são servidos pelo Vite a partir da raiz, por exemplo:
`/Assets/Models/Characters/meu-personagem.glb`.

Estrutura:

- `Models/Characters`: personagens e modelos controláveis.
- `Models/Props`: objetos e itens.
- `Models/Environment`: cenário e elementos de ambiente.
- `Textures/`: texturas organizadas por categoria.
- `Animations/`: animações e arquivos auxiliares.

O PixiJS não possui carregamento nativo de modelos 3D (como GLB/GLTF). Esses arquivos podem ser usados por uma integração 3D apropriada, como Three.js ou Babylon.js.
