# 🏭 Almacén Digital Analítico — Proyecto 3

**Practicante:** Josias  
**Stack:** TypeScript + Three.js + Vitest

## ¿Qué hace este proyecto?

Un gemelo digital 3D de un almacén inteligente que:
- Aplica el algoritmo **Apriori** para encontrar qué productos se compran juntos
- Visualiza un **mapa de calor** (azul→amarillo→rojo) según frecuencia de ventas
- Al **hacer clic** en un estante, ilumina los productos asociados
- Genera **recomendaciones logísticas** si productos afines están lejos entre sí
- Permite **editar posición y tamaño** de cada estante gráficamente

## Estructura del proyecto
```
src/
├── data/
│   ├── inventory.json          # 5 estantes con metadatos
│   └── generateTransactions.ts # Generador de 1000 tickets sintéticos
├── engine/
│   ├── apriori.ts              # Algoritmo Apriori (sin librerías externas)
│   ├── apriori.test.ts         # Tests Vitest (4 tests)
│   └── logistics.ts            # Motor de auditoría logística
├── scene/
│   ├── warehouse.ts            # Escena Three.js + estantes con userData
│   ├── heatmap.ts              # Interpolación de colores por ventas
│   ├── raycaster.ts            # Detección de clic + parpadeo
│   └── controls.ts             # Órbita de cámara + editor de estantes
├── ui/
│   └── panel.ts                # Panel lateral de información
└── main.ts                     # Orquestador principal
```

## Instalación y uso
```bash
npm install
npm run dev       # Servidor de desarrollo
npm run test      # Ejecutar tests del algoritmo Apriori
npm run build     # Build de producción
```

## Controles

| Acción | Control |
|--------|---------|
| Rotar cámara | Clic + arrastrar |
| Zoom | Rueda del mouse |
| Ver asociados | Clic en estante |
| Editar estante | Panel izquierdo |
| Ver recomendación | Botón "Ver en escena" |

## Algoritmo Apriori

| Métrica | Fórmula |
|---------|---------|
| Soporte(A) | transacciones con A / total |
| Confianza(A→B) | Soporte(A∪B) / Soporte(A) |
| Lift(A→B) | Confianza(A→B) / Soporte(B) |

Lift > 1 = asociación positiva (se compran juntos más de lo esperado).
