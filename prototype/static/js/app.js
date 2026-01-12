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
        // 1. Draw generic task box (INCLUDES LABEL)
        const shape = this.bpmnRenderer.handlers['bpmn:Task'](parentNode, element);

        // 2. Draw MCP Icon using the PNG image
        const image = createSvg('image', {
            href: '/static/images/mcp-icon.png',
            x: 5,
            y: 5,
            width: 22,
            height: 22
        });

        parentNode.appendChild(image);
        return shape;
    }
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
