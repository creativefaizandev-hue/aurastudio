/**
 * AURA Studio - Smart Sketching & Shape Auto-Recognition Engine
 * Detects hand-drawn strokes (rough circles, rectangles, lines) and converts them into vectors.
 */
class SketchEngine {
  constructor(canvas, onShapeDetected) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onShapeDetected = onShapeDetected;
    this.isDrawing = false;
    this.points = [];
    
    this.initCanvas();
    this.bindEvents();
  }

  initCanvas() {
    this.canvas.width = 800;
    this.canvas.height = 600;
    this.clear();
  }

  clear() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.fillStyle = '#111827';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Draw grid guidance
    this.ctx.strokeStyle = '#24324A';
    this.ctx.lineWidth = 1;
    for (let x = 0; x < this.canvas.width; x += 40) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, this.canvas.height);
      this.ctx.stroke();
    }
    for (let y = 0; y < this.canvas.height; y += 40) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(this.canvas.width, y);
      this.ctx.stroke();
    }
  }

  bindEvents() {
    const getPos = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
    };

    this.canvas.addEventListener('mousedown', (e) => {
      this.isDrawing = true;
      this.points = [getPos(e)];
    });

    this.canvas.addEventListener('mousemove', (e) => {
      if (!this.isDrawing) return;
      const pt = getPos(e);
      this.points.push(pt);
      this.drawStroke();
    });

    this.canvas.addEventListener('mouseup', () => {
      if (!this.isDrawing) return;
      this.isDrawing = false;
      this.processAndCleanStroke();
    });
  }

  drawStroke() {
    if (this.points.length < 2) return;
    this.ctx.strokeStyle = '#22D3EE';
    this.ctx.lineWidth = 3;
    this.ctx.lineCap = 'round';
    this.ctx.beginPath();
    this.ctx.moveTo(this.points[0].x, this.points[0].y);
    for (let i = 1; i < this.points.length; i++) {
      this.ctx.lineTo(this.points[i].x, this.points[i].y);
    }
    this.ctx.stroke();
  }

  processAndCleanStroke() {
    if (this.points.length < 5) return;

    // Calculate Bounding Box
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    this.points.forEach(p => {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    });

    const width = maxX - minX;
    const height = maxY - minY;
    const centerX = minX + width / 2;
    const centerY = minY + height / 2;

    // First/Last Point distance check for closed shape
    const startPt = this.points[0];
    const endPt = this.points[this.points.length - 1];
    const closureDist = Math.hypot(endPt.x - startPt.x, endPt.y - startPt.y);

    const isClosed = closureDist < Math.max(width, height) * 0.4 || this.points.length > 20;

    let detectedType = 'rectangle';
    let cleanShape = null;

    if (isClosed) {
      // Check for Circle/Ellipse variance
      const idealRadius = (width + height) / 4;
      let totalRadiusVariance = 0;

      this.points.forEach(p => {
        const distToCenter = Math.hypot(p.x - centerX, p.y - centerY);
        totalRadiusVariance += Math.abs(distToCenter - idealRadius);
      });

      const avgVariance = totalRadiusVariance / this.points.length;

      // Aspect ratio test
      const aspectRatio = width / height;

      if (avgVariance < idealRadius * 0.35 && aspectRatio > 0.7 && aspectRatio < 1.3) {
        detectedType = 'circle';
        cleanShape = {
          type: 'circle',
          x: Math.round(centerX - idealRadius),
          y: Math.round(centerY - idealRadius),
          w: Math.round(idealRadius * 2),
          h: Math.round(idealRadius * 2),
          radius: Math.round(idealRadius)
        };
      } else {
        detectedType = 'rectangle';
        cleanShape = {
          type: 'card',
          x: Math.round(minX),
          y: Math.round(minY),
          w: Math.round(width),
          h: Math.round(height)
        };
      }
    } else {
      detectedType = 'button';
      cleanShape = {
        type: 'button',
        x: Math.round(minX),
        y: Math.round(minY),
        w: Math.max(Math.round(width), 120),
        h: Math.max(Math.round(height), 40)
      };
    }

    // Draw the cleaned vector version on canvas
    this.renderCleanedShapeOnCanvas(cleanShape);

    if (this.onShapeDetected) {
      this.onShapeDetected(cleanShape);
    }
  }

  renderCleanedShapeOnCanvas(shape) {
    this.clear();
    this.ctx.strokeStyle = '#7C3AED';
    this.ctx.fillStyle = 'rgba(124, 58, 237, 0.2)';
    this.ctx.lineWidth = 3;

    this.ctx.beginPath();
    if (shape.type === 'circle') {
      this.ctx.arc(shape.x + shape.radius, shape.y + shape.radius, shape.radius, 0, Math.PI * 2);
    } else {
      this.ctx.roundRect(shape.x, shape.y, shape.w, shape.h, 8);
    }
    this.ctx.fill();
    this.ctx.stroke();

    // Render "AUTO-FIXED" label overlay
    this.ctx.fillStyle = '#22D3EE';
    this.ctx.font = '12px "JetBrains Mono", monospace';
    this.ctx.fillText(`✨ Cleaned & Snapped: ${shape.type.toUpperCase()}`, shape.x, Math.max(shape.y - 8, 20));
  }
}