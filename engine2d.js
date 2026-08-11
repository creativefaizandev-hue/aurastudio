/**
 * AURA Studio - 2D App & Web Layout Engine
 * Manages layout creation, artboard selection, UI component rendering, drag/transform, & 1-Click Auto Align
 */
class Engine2D {
  constructor(containerEl, onSelectElement, onStateChange) {
    this.container = containerEl;
    this.onSelectElement = onSelectElement;
    this.onStateChange = onStateChange;

    this.elements = [];
    this.selectedId = null;
    this.isDragging = false;
    this.dragOffset = { x: 0, y: 0 };

    this.initDefaultLayout();
  }

  initDefaultLayout() {
    this.elements = [
      {
        id: 'nav-1',
        type: 'navbar',
        text: 'AURA App Header',
        x: 16,
        y: 20,
        w: 343,
        h: 48,
        bgColor: '#172033',
        textColor: '#22D3EE',
        radius: 8,
        padding: 12
      },
      {
        id: 'heading-1',
        type: 'heading',
        text: 'Design Anything in 3D & 2D',
        x: 20,
        y: 88,
        w: 335,
        h: 40,
        bgColor: 'transparent',
        textColor: '#FFFFFF',
        radius: 0,
        padding: 0
      },
      {
        id: 'card-1',
        type: 'card',
        text: 'Interactive Layout Card with full controls',
        x: 20,
        y: 140,
        w: 335,
        h: 120,
        bgColor: '#172033',
        textColor: '#94A3B8',
        radius: 12,
        padding: 16
      },
      {
        id: 'btn-1',
        type: 'button',
        text: 'Get Started Now',
        x: 20,
        y: 280,
        w: 335,
        h: 48,
        bgColor: '#7C3AED',
        textColor: '#FFFFFF',
        radius: 24,
        padding: 12
      }
    ];

    this.render();
  }

  addElement(type, customProps = {}) {
    const id = 'elem-' + Date.now();
    const defaults = {
      id,
      type,
      text: type.toUpperCase(),
      x: 30,
      y: 100 + (this.elements.length * 20) % 250,
      w: type === 'button' ? 180 : type === 'card' ? 300 : 200,
      h: type === 'heading' ? 36 : type === 'button' ? 44 : 100,
      bgColor: type === 'button' ? '#7C3AED' : type === 'card' ? '#172033' : 'transparent',
      textColor: '#FFFFFF',
      radius: type === 'button' ? 22 : 8,
      padding: 12,
      ...customProps
    };

    this.elements.push(defaults);
    this.selectElement(id);
    this.notifyChange();
  }

  selectElement(id) {
    this.selectedId = id;
    this.render();
    const found = this.elements.find(e => e.id === id);
    if (this.onSelectElement) this.onSelectElement(found);
  }

  updateSelectedProps(props) {
    if (!this.selectedId) return;
    const elem = this.elements.find(e => e.id === this.selectedId);
    if (elem) {
      Object.assign(elem, props);
      this.render();
      this.notifyChange();
    }
  }

  deleteSelected() {
    if (!this.selectedId) return;
    this.elements = this.elements.filter(e => e.id !== this.selectedId);
    this.selectedId = null;
    this.render();
    if (this.onSelectElement) this.onSelectElement(null);
    this.notifyChange();
  }

  duplicateSelected() {
    if (!this.selectedId) return;
    const orig = this.elements.find(e => e.id === this.selectedId);
    if (orig) {
      const clone = { ...orig, id: 'elem-' + Date.now(), x: orig.x + 15, y: orig.y + 15 };
      this.elements.push(clone);
      this.selectElement(clone.id);
      this.notifyChange();
    }
  }

  /**
   * 1-CLICK AUTO ALIGN & LAYOUT CLEANUP
   * Detects disaligned items, aligns them to a uniform X margin, equal Y vertical spacing, and standard widths.
   */
  autoAlignAll() {
    if (this.elements.length === 0) return;

    // Sort elements by Y position
    this.elements.sort((a, b) => a.y - b.y);

    const standardMarginX = 20;
    const targetWidth = 335;
    let currentY = 20;

    this.elements.forEach((elem) => {
      // Auto snap X align
      elem.x = standardMarginX;
      elem.w = targetWidth;
      elem.y = currentY;

      // Calculate vertical rhythm spacing
      currentY += elem.h + 16;
    });

    this.render();
    this.notifyChange();
  }

  render() {
    this.container.innerHTML = '';

    this.elements.forEach(elem => {
      const div = document.createElement('div');
      div.id = elem.id;
      div.className = `absolute cursor-move transition-all border ${elem.id === this.selectedId ? 'elem-selected border-accent' : 'border-transparent'}`;
      div.style.left = `${elem.x}px`;
      div.style.top = `${elem.y}px`;
      div.style.width = `${elem.w}px`;
      div.style.height = `${elem.h}px`;
      div.style.backgroundColor = elem.bgColor;
      div.style.color = elem.textColor;
      div.style.borderRadius = `${elem.radius}px`;
      div.style.padding = `${elem.padding}px`;
      div.style.boxSizing = 'border-box';

      // Inner Component Preview rendering
      if (elem.type === 'button') {
        div.className += ' flex items-center justify-center font-bold text-sm shadow-md';
        div.innerText = elem.text || 'Button';
      } else if (elem.type === 'card') {
        div.className += ' border border-border-color shadow-lg';
        div.innerHTML = `<div class="font-semibold mb-1 text-slate-200">Card Item</div><p class="text-xs opacity-80">${elem.text}</p>`;
      } else if (elem.type === 'navbar') {
        div.className += ' flex items-center justify-between border border-border-color';
        div.innerHTML = `<span class="font-bold text-accent text-xs">${elem.text}</span><div class="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-[10px] text-white font-bold">U</div>`;
      } else if (elem.type === 'heading') {
        div.className += ' font-bold text-lg leading-tight flex items-center';
        div.innerText = elem.text || 'Heading Title';
      } else if (elem.type === 'input') {
        div.className += ' border border-border-color bg-surface-2 text-slate-400 flex items-center px-3 text-xs';
        div.innerText = elem.text || 'Type input here...';
      } else {
        div.innerText = elem.text || elem.type;
      }

      // Drag listener
      div.addEventListener('mousedown', (e) => {
        e.stopPropagation();
        this.selectElement(elem.id);
        this.isDragging = true;
        this.dragOffset = {
          x: e.clientX - elem.x,
          y: e.clientY - elem.y
        };
      });

      this.container.appendChild(div);
    });

    // Handle stage drag movement
    const onMouseMove = (e) => {
      if (!this.isDragging || !this.selectedId) return;
      const selected = this.elements.find(item => item.id === this.selectedId);
      if (selected) {
        selected.x = Math.max(0, Math.round(e.clientX - this.dragOffset.x));
        selected.y = Math.max(0, Math.round(e.clientY - this.dragOffset.y));

        const targetEl = document.getElementById(selected.id);
        if (targetEl) {
          targetEl.style.left = `${selected.x}px`;
          targetEl.style.top = `${selected.y}px`;
        }

        if (this.onSelectElement) this.onSelectElement(selected);
      }
    };

    const onMouseUp = () => {
      if (this.isDragging) {
        this.isDragging = false;
        this.notifyChange();
      }
    };

    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  }

  getState() {
    return JSON.parse(JSON.stringify(this.elements));
  }

  setState(state) {
    this.elements = JSON.parse(JSON.stringify(state));
    this.render();
  }

  notifyChange() {
    if (this.onStateChange) this.onStateChange(this.getState());
  }
}