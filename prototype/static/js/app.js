// Helper to create SVG
function createSvg(tagName, attrs) {
    var el = document.createElementNS('http://www.w3.org/2000/svg', tagName);
    for (var key in attrs) {
        el.setAttribute(key, attrs[key]);
    }
    return el;
}

// 1. Define the Custom Renderer
class CustomRenderer {
    constructor(eventBus, bpmnRenderer) {
        this.bpmnRenderer = bpmnRenderer;

        eventBus.on('render.shape', 1500, (event) => {
            const element = event.element;
            const bo = element.businessObject;

            if (element.type === 'bpmn:ServiceTask') {
                // Check topic. If moddle missing, might be in $attrs
                const topic = bo.topic || (bo.$attrs && bo.$attrs['camunda:topic']);

                if (topic === 'ai-task') {
                    return this.renderAiTask(event.gfx, element);
                }
                if (topic === 'mcp-task') {
                    return this.renderMcpTask(event.gfx, element);
                }
            }
        });

        // Intercept Connections to make them dashed if connecting to MCP
        eventBus.on('render.connection', 1500, (event) => {
            const element = event.element;

            if (element.type === 'bpmn:SequenceFlow') {
                if (isMcp(element.source) || isMcp(element.target)) {
                    return this.renderDashedConnection(event.gfx, element);
                }
            }
        });
    }

    renderDashedConnection(parentNode, element) {
        // Use standard renderer to get the path string (d attribute) logic? 
        // Or simple line polyline.
        // bpmn-js renders curves. Let's try to reuse the built-in path generator or just standard polyline for prototype.
        // For simplicity in a prototype without access to internal PathMap/Layout, we iterate waypoints.

        const line = createSvg('path', {
            d: getLinePath(element.waypoints),
            fill: 'none',
            stroke: '#999',
            strokeWidth: 2,
            strokeDasharray: '5, 5',
            markerEnd: 'url(#sequenceflow-end-white-black)' // This might need a valid marker ID or custom one
        });

        // We'll skip the marker for now to avoid ID issues, or just use simple line
        parentNode.appendChild(line);
        return line;
    }

    renderAiTask(parentNode, element) {
        // 1. Draw generic task box (INCLUDES LABEL)
        const shape = this.bpmnRenderer.handlers['bpmn:Task'](parentNode, element);

        // 2. Draw "Agent Icon" (4-pointed star / rhombus)
        const path = createSvg('path', {
            d: 'M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z',
            transform: 'translate(6, 6) scale(0.9)',
            fill: '#000',
            fillOpacity: '0.1',
            stroke: 'black',
            strokeWidth: 2
        });

        parentNode.appendChild(path);
        return shape;
    }

    renderMcpTask(parentNode, element) {
        // Redesign: MCPs are "Tools" --> Circular Node
        const size = 50; // Smaller than standard task
        element.width = size;
        element.height = size;

        // 1. Draw Circle
        const circle = createSvg('circle', {
            cx: size / 2,
            cy: size / 2,
            r: size / 2,
            stroke: '#52b415', // Fluxnova Green / or Dark Grey per screenshot
            strokeWidth: 2,
            fill: 'white' // User requested not black
        });

        parentNode.appendChild(circle);

        // 2. Draw MCP Icon using the PNG image (Centered)
        const iconSize = 28;
        const image = createSvg('image', {
            href: '/static/images/mcp-icon.png',
            x: (size - iconSize) / 2,
            y: (size - iconSize) / 2,
            width: iconSize,
            height: iconSize
        });

        parentNode.appendChild(image);

        // Return shape for hit detection
        return circle;
    }
}

// Helper to check if element is MCP
function isMcp(element) {
    if (!element || !element.businessObject) return false;
    const bo = element.businessObject;
    const topic = bo.topic || (bo.$attrs && bo.$attrs['camunda:topic']);
    return topic === 'mcp-task';
}

function getLinePath(waypoints) {
    let d = '';
    waypoints.forEach((p, index) => {
        d += (index === 0 ? 'M' : 'L') + p.x + ',' + p.y + ' ';
    });
    return d;
}

CustomRenderer.$inject = ['eventBus', 'bpmnRenderer'];

// 2. Define Custom Palette Provider
class CustomPaletteProvider {
    constructor(palette, create, elementFactory, translate) {
        this.create = create;
        this.elementFactory = elementFactory;
        this.translate = translate;
        palette.registerProvider(this);
    }

    getPaletteEntries(element) {
        const { create, elementFactory, translate } = this;

        function createAction(topic, typeName, className) {
            return function (event) {
                const shape = elementFactory.createShape({ type: 'bpmn:ServiceTask' });
                shape.businessObject.type = 'external';
                shape.businessObject.topic = topic;
                shape.businessObject.name = typeName;
                create.start(event, shape);
            };
        }

        return {
            'create.ai-task': {
                group: 'activity',
                className: 'bpmn-icon-ai-task',
                title: translate('Create AI Task'),
                action: {
                    dragstart: createAction('ai-task', 'AI Task'),
                    click: createAction('ai-task', 'AI Task')
                }
            },
            'create.mcp-task': {
                group: 'activity',
                className: 'bpmn-icon-mcp-task',
                title: translate('Create MCP Task'),
                action: {
                    dragstart: createAction('mcp-task', 'MCP Task'),
                    click: createAction('mcp-task', 'MCP Task')
                }
            }
        };
    }
}
CustomPaletteProvider.$inject = ['palette', 'create', 'elementFactory', 'translate'];


// 3. Initialize App
async function init() {
    var modeler = new BpmnJS({
        container: '#canvas',
        additionalModules: [
            {
                __init__: ['customRenderer', 'customPaletteProvider'],
                customRenderer: ['type', CustomRenderer],
                customPaletteProvider: ['type', CustomPaletteProvider]
            }
        ]
    });

    // Initialize Properties Panel
    new PropertiesPanel(modeler, 'properties-panel');

    // Save Button Logic
    const saveBtn = document.getElementById('save-btn');
    if (saveBtn) {
        saveBtn.addEventListener('click', async () => {
            try {
                const { xml } = await modeler.saveXML({ format: true });

                const response = await fetch('/api/save', {
                    method: 'POST',
                    headers: { 'Content-Type': 'text/plain' }, // Sending raw XML
                    body: xml
                });

                if (response.ok) {
                    alert('Diagram Saved Successfully!');
                } else {
                    alert('Failed to save diagram.');
                }
            } catch (err) {
                console.error('Save Error', err);
                alert('Error generating XML: ' + err.message);
            }
        });
    }

    try {
        const response = await fetch('/static/data/diagram.bpmn');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const xml = await response.text();

        await modeler.importXML(xml);
        console.log('Diagram loaded!');

    } catch (err) {
        console.error('Error loading diagram', err);
    }
}

// Start
init();
