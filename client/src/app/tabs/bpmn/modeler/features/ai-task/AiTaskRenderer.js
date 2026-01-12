import BaseRenderer from 'diagram-js/lib/draw/BaseRenderer';

import {
    append as svgAppend,
    attr as svgAttr,
    create as svgCreate,
    classes as svgClasses
} from 'tiny-svg';

import {
    getRoundRectPath
} from 'bpmn-js/lib/draw/BpmnRenderUtil';

import {
    is,
    getBusinessObject
} from 'bpmn-js/lib/util/ModelUtil';

import { isNil } from 'min-dash';

const HIGH_PRIORITY = 1500;
const TASK_BORDER_RADIUS = 10;

export default class AiTaskRenderer extends BaseRenderer {
    constructor(eventBus, bpmnRenderer) {
        super(eventBus, HIGH_PRIORITY);

        this.bpmnRenderer = bpmnRenderer;
    }

    canRender(element) {
        const businessObject = getBusinessObject(element);

        return is(element, 'bpmn:ServiceTask') && businessObject.topic === 'ai-task';
    }

    drawShape(parentNode, element) {
        const shape = this.bpmnRenderer.drawShape(parentNode, element);

        // AI Task Icon (Diamond)
        const iconPath = 'M12 2L2 12l10 10 10-10L12 2zM12 5l7 7-7 7-7-7 7-7z';

        // Create the icon SVG element
        const icon = svgCreate('path');
        svgAttr(icon, {
            d: iconPath,
            transform: 'scale(0.8) translate(8, 8)', // Scale and Position
            stroke: 'black',
            strokeWidth: 1,
            fill: 'white' // Or 'none' depending on preference
        });

        // The default renderer draws the Service Task gears. 
        // We need to remove them or hide them, OR we can draw the rectangle ourselves 
        // and NOT call bpmnRenderer.drawShape for the gears.
        // However, drawShape returns the visual that acts as the hit shape.

        // Easier approach: Draw the rectangle manually to avoid the gears, 
        // effectively replacing the default Service Task rendering.

        // Clear the parent node if we called bpmnRenderer (which added gears)
        // Actually, calling bpmnRenderer.drawShape draws the Whole task (rect + gears).
        // Let's NOT call super implementation or bpmnRenderer.drawShape for logic.

        // Refined approach: Draw the generic Task box, then add our icon.
        // access generic task drawing from bpmnRenderer handlers? No, they are private-ish.

        // Let's reimplement drawing the rounded rect:
        const rect = svgCreate('path');

        svgAttr(rect, {
            d: getRoundRectPath(element, TASK_BORDER_RADIUS),
            fill: getFillColor(element, 'white'),
            stroke: getStrokeColor(element, 'black'),
            strokeWidth: 2
        });

        svgAppend(parentNode, rect);
        svgAppend(parentNode, icon);

        return shape; // We should return the shape that interacts.
    }
}

// Helper to handle partial implementation of drawing
AiTaskRenderer.prototype.drawShape = function (parentNode, element) {

    // 1. Draw the rounded rectangle (The Task Box)
    const width = element.width;
    const height = element.height;

    const rect = svgCreate('rect');
    svgAttr(rect, {
        x: 0,
        y: 0,
        width: width,
        height: height,
        rx: TASK_BORDER_RADIUS,
        ry: TASK_BORDER_RADIUS,
        stroke: 'black',
        strokeWidth: 2,
        fill: 'white'
    });

    svgAppend(parentNode, rect);

    // 2. Draw the Diamond Icon (Icon for AI)
    // Position it top-left, typically where task icons go (approx 15, 15)
    const p = svgCreate('path');
    svgAttr(p, {
        d: 'M12 2L2 12l10 10 10-10L12 2zM12 5l7 7-7 7-7-7 7-7z',
        fill: 'black', // The icon fill
        stroke: 'none'
    });

    // Scale down and move to position
    // Original path is 24x24. Standard BPMM icons are often localized.
    // Top left corner.
    svgAttr(p, {
        transform: 'translate(6, 6) scale(0.9)'
    });

    svgAppend(parentNode, p);

    return rect;
};


AiTaskRenderer.$inject = ['eventBus', 'bpmnRenderer'];

// Helpers for color
function getFillColor(element, defaultColor) {
    return element.businessObject.di.fill || defaultColor;
}

function getStrokeColor(element, defaultColor) {
    return element.businessObject.di.stroke || defaultColor;
}
