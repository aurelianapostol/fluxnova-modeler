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
                
                <div class="pp-label-row">
                    <label class="pp-label">Instructions</label>
                    <button class="pp-ai-button" data-action="generate-instructions" title="Generate Instructions with AI">
                        <!-- Star Icon -->
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z"></path>
                        </svg>
                        Generate
                    </button>
                </div>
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

        // AI Generation Handler
        const genBtn = this.container.querySelector('[data-action="generate-instructions"]');
        if (genBtn) {
            genBtn.addEventListener('click', async () => {
                const instructionsBox = this.container.querySelector('[data-bind-attr="instructions"]');
                const instructions = instructionsBox.value || '';

                // User requirement: send content of instructions
                // If instructions box is empty, the user might want to generate FROM SCRATCH based on Description? 
                // Or just send empty? Let's check user's request: "send the content of instructions".
                // We'll proceed even if empty, or maybe fallback to description if empty? 
                // Let's rely on what's in the box.

                genBtn.disabled = true;
                genBtn.innerHTML = 'Thinking...';
                instructionsBox.value = ''; // Clear previous/current to make room for stream

                try {
                    // 1. Init Session
                    const initRes = await fetch('/api/init_session', { method: 'POST' });
                    const sessionData = await initRes.json();
                    const sessionId = sessionData.session_id;

                    // 2. Run SSE
                    const response = await fetch('/api/run_sse', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            session_id: sessionId,
                            agent_id: 'system_prompt_agent', // Default requested
                            inputs: { instructions: instructions } // Send instructions content
                        })
                    });

                    const reader = response.body.getReader();
                    const decoder = new TextDecoder();
                    let resultText = '';

                    while (true) {
                        const { done, value } = await reader.read();
                        if (done) break;
                        const chunk = decoder.decode(value);
                        // Assuming the chunk is raw text or SSE data. 
                        // If SSE 'data: ...', we need to parse. 
                        // For this prototype, I'll assume raw text stream or simple SSE.
                        // Let's accumulate.
                        resultText += chunk;
                        instructionsBox.value = resultText;

                        // Valid property update
                        bo.$attrs['instructions'] = resultText;
                    }

                } catch (err) {
                    console.error('Generation failed', err);
                    instructionsBox.value = 'Error generating instructions.';
                } finally {
                    genBtn.disabled = false;
                    genBtn.innerHTML = `
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z"></path>
                        </svg> Generate`;
                }
            });
        }
    }
}
