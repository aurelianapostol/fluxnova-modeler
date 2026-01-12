import {
    is
} from 'bpmn-js/lib/util/ModelUtil';

export default function AiTaskTranslate(selection) {
    return function (template, replacements) {
        if (typeof template !== 'string') {
            return template;
        }

        // Handle "Service Task" (and uppercase just in case)
        if (template.toLowerCase() === 'service task') {

            try {
                const selectedElements = selection.get();
                if (selectedElements.length === 1) {
                    const element = selectedElements[0];
                    if (is(element, 'bpmn:ServiceTask') && element.businessObject.topic === 'ai-task') {
                        return 'AI Task';
                    }
                }
            } catch (e) {
                // ignore
            }
        }

        // Default replacement logic
        replacements = replacements || {};
        return template.replace(/{([^}]+)}/g, function (_, key) {
            return replacements[key] || '{' + key + '}';
        });
    };
}

AiTaskTranslate.$inject = ['selection'];
