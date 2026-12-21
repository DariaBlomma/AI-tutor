import postcss from 'postcss';
import type { AtRule, Plugin, Rule } from 'postcss';

// Раскладывает CSS-файлы по каскадным слоям (@layer) по пути файла.
//
// Зачем: при code splitting порядок конкатенации CSS в прод-бандле отличается
// от порядка инжекта стилей в dev-сервере, и переопределения между модулями
// (например, фичевый класс поверх класса ui-kit) ведут себя по-разному.
// Слой задаёт приоритет правила независимо от порядка подключения файла.
//
// Порядок слоёв объявлен один раз в index.html — там он и правится.

// Порядок правил внутри карты = порядок проверки (специфичное раньше общего).
const LAYER_RULES: Array<[RegExp, string]> = [
  // Стили из внешних пакетов — самый нижний слой.
  [/\/node_modules\//, 'vendor'],
  // Глобальный ресет и переменные.
  [/\/src\/shared\/styles\//, 'global'],
  // Базовые компоненты ui-kit — ниже потребляющих их модулей.
  [/\/src\/shared\/ui-kit\//, 'ui-kit'],
  // Прочий shared (widgets, layouts, icons) — выше ui-kit.
  [/\/src\/shared\//, 'shared'],
  // Внутри фичи: base → widgets → layouts → views.
  [/\/src\/[^/]+\/ui\/base\//, 'ui-base'],
  [/\/src\/[^/]+\/ui\/widgets\//, 'ui-widgets'],
  [/\/src\/[^/]+\/ui\/layouts\//, 'ui-layouts'],
  [/\/src\/[^/]+\/ui\/views\//, 'ui-views'],
  // Роутинг — самый верх.
  [/\/src\/routes\//, 'routes'],
];

// Запасной слой для путей вне карты: наверху, но с предупреждением при сборке.
const FALLBACK_LAYER = 'misc';

// Ат-рулы, которые обязаны остаться на верхнем уровне файла (внутри @layer их держать нельзя).
const NON_LAYERABLE = new Set(['import', 'charset', 'namespace', 'layer']);

const getLayer = (from?: string): string => {
  const path = (from || '').replace(/\\/g, '/');
  for (const [pattern, layer] of LAYER_RULES) {
    if (pattern.test(path)) return layer;
  }
  return FALLBACK_LAYER;
};

const isMovable = (node: AtRule | Rule): boolean =>
  node.type !== 'atrule' || !NON_LAYERABLE.has(node.name);

export default {
  postcssPlugin: 'layer-by-path',
  OnceExit(root, { result }) {
    const layer = getLayer(result.opts.from);
    if (!layer) return;

    const movable = root.nodes.filter(
      (node): node is AtRule | Rule =>
        (node.type === 'rule' || node.type === 'atrule') && isMovable(node as AtRule | Rule),
    );
    if (!movable.length) return;

    if (layer === FALLBACK_LAYER) {
      console.warn(
        `[layer-by-path] путь вне карты слоёв: ${result.opts.from} → @layer ${FALLBACK_LAYER}`,
      );
    }

    const block = postcss.atRule({ name: 'layer', params: layer, source: root.source });
    root.append(block);
    movable.forEach((node) => block.append(node));
  },
} satisfies Plugin;
