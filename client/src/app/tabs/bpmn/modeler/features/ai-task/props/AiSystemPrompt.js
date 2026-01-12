import { TextFieldEntry, TextAreaEntry } from '@bpmn-io/properties-panel';
import { useService } from 'bpmn-js-properties-panel';
import { getBusinessObject } from 'bpmn-js/lib/util/ModelUtil';

export default function AiSystemPrompt(props) {
  const { element } = props;

  const debounce = useService('debounceInput');
  const modeling = useService('modeling');
  const bpmnFactory = useService('bpmnFactory');

  const getValue = () => {
    const businessObject = getBusinessObject(element);
    const extensionElements = businessObject.extensionElements;

    if (!extensionElements) {
      return '';
    }

    const properties = extensionElements.values.find(value => value.$type === 'camunda:Properties');

    if (!properties || !properties.values) {
      return '';
    }

    const property = properties.values.find(value => value.name === 'aiSystemPrompt');
    return property ? property.value : '';
  };

  const setValue = (value) => {
    const businessObject = getBusinessObject(element);
    let extensionElements = businessObject.extensionElements;

    // Create extensionElements if they don't exist
    if (!extensionElements) {
      extensionElements = bpmnFactory.create('bpmn:ExtensionElements', {
        values: []
      });
      modeling.updateProperties(element, { extensionElements });
    }

    // Find or create camunda:Properties
    let properties = extensionElements.values.find(value => value.$type === 'camunda:Properties');

    if (!properties) {
      properties = bpmnFactory.create('camunda:Properties', {
        values: []
      });
      modeling.updateModdleProperties(element, extensionElements, {
        values: [...extensionElements.values, properties]
      });
    }

    // Find or create the specific property
    let property = properties.values.find(value => value.name === 'aiSystemPrompt');

    // Update logic
    if (property) {
      property.value = value;
      // We need to trigger update. modifying the object directly might not be enough for undo/redo?
      // modeling.updateModdleProperties is safer, but deeply nested updates are tricky.
      // Direct mutation + updateModdleProperties on the parent is common pattern.
      modeling.updateModdleProperties(element, properties, {
        values: [...properties.values]
      });
    } else {
      property = bpmnFactory.create('camunda:Property', {
        name: 'aiSystemPrompt',
        value: value
      });
      modeling.updateModdleProperties(element, properties, {
        values: [...properties.values, property]
      });
    }
  };

  return TextAreaEntry({
    element,
    id: 'ai-system-prompt',
    label: 'AI System Prompt',
    getValue,
    setValue,
    debounce,
    rows: 4
  });
}
