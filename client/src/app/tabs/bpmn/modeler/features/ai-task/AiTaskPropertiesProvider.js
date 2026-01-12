```javascript
import {
    is
} from 'bpmn-js/lib/util/ModelUtil';

import AiSystemPrompt from './props/AiSystemPrompt';

const HIGHER_PRIORITY = 2000;

export default class AiTaskPropertiesProvider {
  constructor(propertiesPanel) {
    propertiesPanel.registerProvider(HIGHER_PRIORITY, this);
  }

  getGroups(element) {
    return (groups) => {
      
      if (is(element, 'bpmn:ServiceTask') && element.businessObject.topic === 'ai-task') {
        
        const aiGroup = {
          id: 'ai-task-group',
          label: 'AI Configuration',
          entries: [
            {
              id: 'ai-system-prompt',
              element,
              component: AiSystemPrompt,
              isEdited: isTextFieldEntryEdited
            }
          ]
        };

        // Add to the top of the properties panel (index 0)
        groups.unshift(aiGroup);
      }
      
      return groups;
    };
  }

  getHeaderEntries(element) {
    // Keep the header entries logic if we want to add custom header actions in future
    // For label change, we rely on the AiTaskTranslate module.
    return function(entries) {
      return entries;
    };
  }
}

AiTaskPropertiesProvider.$inject = [ 'propertiesPanel' ];

function isTextFieldEntryEdited(element) {
    // Simplified check
    return false;
}
```
