class PropertiesPanel {
    constructor(modeler, containerId) {
        this.modeler = modeler;
        this.container = document.getElementById(containerId);
        this.eventBus = modeler.get('eventBus');
        this.modeling = modeler.get('modeling');

        this.init();
    }

    init() {
        this.eventBus.on('selection.changed', (e) => {
            const selection = e.newSelection;
            if (selection.length === 1) {
                this.update(selection[0]);
            } else {
                this.close();
            }
        });

        this.eventBus.on('element.changed', (e) => {
            if (this.currentElement && e.element.id === this.currentElement.id) {
                // Potential re-render or sync if needed
            }
        });
    }

    close() {
        this.container.classList.remove('open');
        this.container.innerHTML = '';
        this.currentElement = null;
    }

    update(element) {
        this.currentElement = element;
        const bo = element.businessObject;
        const topic = bo.topic || (bo.$attrs && bo.$attrs['camunda:topic']);

        if (element.type === 'bpmn:ServiceTask' && (topic === 'ai-task' || topic === 'mcp-task')) {
            this.render(element, topic);
            this.container.classList.add('open');
        } else {
            this.close();
        }
    }

    render(element, type) {
        let html = '';
        const bo = element.businessObject;

        // Helper to get value securely
        const getVal = (key) => bo.$attrs[key] || '';
        const getName = () => bo.name || '';

        // Header
        const title = type === 'ai-task' ? 'AI Agent' : 'MCP Tool';
        html += `
            <div class="pp-header">
                <span class="pp-header-title">${title} Properties</span>
            </div>
        `;

        if (type === 'ai-task') {
            html += this.renderAiForm(element, bo);
        } else if (type === 'mcp-task') {
            html += this.renderMcpForm(element, bo);
        }

        this.container.innerHTML = html;
        this.bindEvents(element, bo);
    }

    renderAiForm(element, bo) {
        const getVal = (key) => bo.$attrs[key] || '';
        return `
            <div class="pp-group">
                <span class="pp-group-title">General</span>
                
                <label class="pp-label">Agent Name</label>
                <input class="pp-input" data-bind="name" value="${bo.name || ''}" />
                
                <label class="pp-label">Agent ID</label>
                <input class="pp-input" data-bind="id" value="${bo.id}" disabled />
                
                <label class="pp-label">Agent Description</label>
                <textarea class="pp-textarea" data-bind-attr="agentDescription">${getVal('agentDescription')}</textarea>
                
                <label class="pp-label">Instructions</label>
                <textarea class="pp-textarea" data-bind-attr="instructions" style="min-height: 100px;">${getVal('instructions')}</textarea>
                
                <label class="pp-label">Model</label>
                <select class="pp-select" data-bind-attr="model">
                    <option value="gemini-2.5-flash" ${getVal('model') === 'gemini-2.5-flash' ? 'selected' : ''}>gemini-2.5-flash</option>
                    <option value="gemini-pro" ${getVal('model') === 'gemini-pro' ? 'selected' : ''}>gemini-pro</option>
                    <option value="gpt-4" ${getVal('model') === 'gpt-4' ? 'selected' : ''}>gpt-4</option>
                </select>

                <label class="pp-label">URL</label>
                <input class="pp-input" data-bind-attr="url" value="${getVal('url')}" />

                <label class="pp-label">Input</label>
                <input class="pp-input" data-bind-attr="input" value="${getVal('input')}" />
                
                <label class="pp-label">Output</label>
                <input class="pp-input" data-bind-attr="output" value="${getVal('output')}" />
            </div>
        `;
    }

    renderMcpForm(element, bo) {
        const getVal = (key) => bo.$attrs[key] || '';
        return `
            <div class="pp-group">
                <span class="pp-group-title">MCP Configuration</span>
                
                <label class="pp-label">Name</label>
                <input class="pp-input" data-bind="name" value="${bo.name || ''}" />
                
                <label class="pp-label">URL</label>
                <input class="pp-input" data-bind-attr="url" value="${getVal('url')}" />
                
                <label class="pp-label">OpenAPI Spec</label>
                <textarea class="pp-textarea" data-bind-attr="openapiSpec">${getVal('openapiSpec')}</textarea>
                
                <label class="pp-label">Input</label>
                <input class="pp-input" data-bind-attr="input" value="${getVal('input')}" />
                
                <label class="pp-label">Output</label>
                <input class="pp-input" data-bind-attr="output" value="${getVal('output')}" />
            </div>
        `;
    }

    bindEvents(element, bo) {
        const inputs = this.container.querySelectorAll('input, textarea, select');

        inputs.forEach(input => {
            input.addEventListener('input', (event) => {
                const val = event.target.value;
                const bind = event.target.getAttribute('data-bind');
                const bindAttr = event.target.getAttribute('data-bind-attr');

                if (bind) {
                    // Update standard property (like name) via modeling to trigger redraw
                    if (bind === 'name') {
                        this.modeling.updateLabel(element, val);
                    }
                } else if (bindAttr) {
                    // Update extension attribute (stored in $attrs for prototype simplicity)
                    // We don't have a command stack for this without a real moddle, so we modify directly
                    // To trigger change events, we might need a command, but direct mod works for prototype state
                    bo.$attrs[bindAttr] = val;
                }
            });
        });
    }
}
