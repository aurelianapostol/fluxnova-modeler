import {
    is
} from 'bpmn-js/lib/util/ModelUtil';

export default class AiTaskReplaceMenuProvider {
    constructor(popupMenu, translate, bpmnReplace, elementFactory, modeling) {
        popupMenu.registerProvider('bpmn-replace', this);

        this._translate = translate;
        this._bpmnReplace = bpmnReplace;
        this._elementFactory = elementFactory;
        this._modeling = modeling;
    }

    getPopupMenuEntries(element) {
        const {
            _translate,
            _bpmnReplace,
            _modeling,
            _elementFactory
        } = this;

        // Only allow for activities that can be a Service Task
        if (!is(element, 'bpmn:Task') && !is(element, 'bpmn:Activity')) {
            return {};
        }

        return {
            'replace-with-ai-task': {
                className: 'bpmn-icon-ai-task',
                label: _translate('AI Task'),
                action: function () {
                    const newElement = _bpmnReplace.replaceElement(element, {
                        type: 'bpmn:ServiceTask'
                    });

                    // Configure it as AI task
                    _modeling.updateProperties(newElement, {
                        type: 'external',
                        topic: 'ai-task',
                        name: 'AI Task'
                    });
                }
            }
        };
    }
}

AiTaskReplaceMenuProvider.$inject = [
    'popupMenu',
    'translate',
    'bpmnReplace',
    'elementFactory',
    'modeling'
];
