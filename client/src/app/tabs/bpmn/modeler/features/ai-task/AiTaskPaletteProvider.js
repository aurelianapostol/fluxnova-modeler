import {
    assign
} from 'min-dash';

export default class AiTaskPaletteProvider {
    constructor(palette, create, elementFactory, translate) {
        this._create = create;
        this._elementFactory = elementFactory;
        this._translate = translate;

        palette.registerProvider(this);
    }

    getPaletteEntries(element) {
        const {
            _create,
            _elementFactory,
            _translate
        } = this;

        function createAiTask(event) {
            const shape = _elementFactory.createShape({
                type: 'bpmn:ServiceTask'
            });

            shape.businessObject.type = 'external';
            shape.businessObject.topic = 'ai-task';
            shape.businessObject.name = 'AI Task';

            _create.start(event, shape);
        }

        return {
            'create.ai-task': {
                group: 'activity',
                className: 'bpmn-icon-ai-task',
                title: _translate('Create AI Task'),
                action: {
                    dragstart: createAiTask,
                    click: createAiTask
                }
            }
        };
    }
}

AiTaskPaletteProvider.$inject = [
    'palette',
    'create',
    'elementFactory',
    'translate'
];
