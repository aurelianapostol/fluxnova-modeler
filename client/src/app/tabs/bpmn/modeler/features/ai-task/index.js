import AiTaskPaletteProvider from './AiTaskPaletteProvider';
import AiTaskReplaceMenuProvider from './AiTaskReplaceMenuProvider';
import AiTaskRenderer from './AiTaskRenderer';

export default {
    __init__: ['aiTaskPaletteProvider', 'aiTaskReplaceMenuProvider', 'aiTaskRenderer'],
    aiTaskPaletteProvider: ['type', AiTaskPaletteProvider],
    aiTaskReplaceMenuProvider: ['type', AiTaskReplaceMenuProvider],
    aiTaskRenderer: ['type', AiTaskRenderer]
};
