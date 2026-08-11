/**
 * AURA Studio Main Application Controller
 * Coordinates State Management, Undo/Redo Stacks, UI Sync, & Multi-Engine Integration
 */
document.addEventListener('DOMContentLoaded', () => {
  // Initialize Lucide Icons
  if (window.lucide) lucide.createIcons();

  // State Management & History Stack
  const historyStack = [];
  let historyIndex = -1;
  let activeMode = '2d'; // '2d', '3d', or 'sketch'
  let activeFiles = {};
  let selectedFileKey = '';

  // DOM Elements
  const btn2D = document.getElementById('mode-2d-btn');
  const btn3D = document.getElementById('mode-3d-btn');
  const btnSketch = document.getElementById('mode-sketch-btn');

  const viewport2D = document.getElementById('viewport-2d');
  const viewport3D = document.getElementById('viewport-3d');
  const viewportSketch = document.getElementById('viewport-sketch');

  const group2DControls = document.getElementById('controls-2d-group');
  const group3DControls = document.getElementById('controls-3d-group');
  const sketchToolsBar = document.getElementById('sketch-tools-bar');

  const btnUndo = document.getElementById('btn-undo');
  const btnRedo = document.getElementById('btn-redo');
  const btnAutoAlign = document.getElementById('btn-auto-align');

  const inspectorEmpty = document.getElementById('inspector-empty');
  const inspectorForm = document.getElementById('inspector-form');
  const badgeSelectedType = document.getElementById('selected-type-badge');

  // Input Fields
  const inputText = document.getElementById('prop-text');
  const inputX = document.getElementById('prop-x');
  const inputY = document.getElementById('prop-y');
  const inputW = document.getElementById('prop-w');
  const inputH = document.getElementById('prop-h');
  const inputBgColor = document.getElementById('prop-bg-color');
  const inputTextColor = document.getElementById('prop-text-color');
  const inputRadius = document.getElementById('prop-radius');
  const inputPadding = document.getElementById('prop-padding');
  const valRadius = document.getElementById('prop-radius-val');
  const valPadding = document.getElementById('prop-padding-val');

  // Modal DOM
  const modalExport = document.getElementById('export-modal');
  const btnExportModal = document.getElementById('btn-export-modal');
  const btnCloseModal = document.getElementById('btn-close-modal');
  const tabExportHTML = document.getElementById('tab-export-html');
  const tabExportAngular = document.getElementById('tab-export-angular');
  const fileListContainer = document.getElementById('export-file-list');
  const codePreview = document.getElementById('code-preview-content');
  const activeFileTitle = document.getElementById('active-file-title');
  const btnCopyCode = document.getElementById('btn-copy-code');
  const btnDownloadZip = document.getElementById('btn-download-zip');

  // Instantiate Engines
  const canvasDropzone = document.getElementById('canvas-dropzone');
  const threeContainer = document.getElementById('three-container');
  const sketchCanvas = document.getElementById('sketch-canvas');

  // 1. 2D Engine Instance
  const engine2D = new Engine2D(canvasDropzone, onObjectSelected, onStatePush);

  // 2. 3D Engine Instance
  const engine3D = new Engine3D(threeContainer, onObjectSelected);

  // 3. Sketch Engine Instance
  const sketchEngine = new SketchEngine(sketchCanvas, (detectedShape) => {
    // Automatically add the detected/cleaned vector shape into the 2D layout engine!
    engine2D.addElement(detectedShape.type, {
      x: Math.min(detectedShape.x, 200),
      y: Math.min(detectedShape.y, 400),
      w: detectedShape.w,
      h: detectedShape.h,
      radius: detectedShape.radius || 8
    });
  });

  // Mode Switch Handler
  function switchMode(mode) {
    activeMode = mode;
    btn2D.classList.toggle('active', mode === '2d');
    btn3D.classList.toggle('active', mode === '3d');
    btnSketch.classList.toggle('active', mode === 'sketch');

    viewport2D.classList.toggle('hidden', mode !== '2d');
    viewport3D.classList.toggle('hidden', mode !== '3d');
    viewportSketch.classList.toggle('hidden', mode !== 'sketch');

    group2DControls.classList.toggle('hidden', mode === '3d');
    group3DControls.classList.toggle('hidden', mode !== '3d');
    sketchToolsBar.classList.toggle('hidden', mode !== 'sketch');
  }

  btn2D.addEventListener('click', () => switchMode('2d'));
  btn3D.addEventListener('click', () => switchMode('3d'));
  btnSketch.addEventListener('click', () => switchMode('sketch'));

  // Clear Sketch button
  document.getElementById('sketch-clear-btn').addEventListener('click', () => sketchEngine.clear());

  // Add Element listeners
  document.querySelectorAll('.add-elem-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const type = btn.getAttribute('data-type');
      engine2D.addElement(type);
    });
  });

  document.querySelectorAll('.add-3d-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const shape = btn.getAttribute('data-shape');
      engine3D.add3DShape(shape);
    });
  });

  // Undo / Redo System Manager
  function onStatePush(state) {
    if (historyIndex < historyStack.length - 1) {
      historyStack.splice(historyIndex + 1);
    }
    historyStack.push(state);
    historyIndex = historyStack.length - 1;
    updateUndoRedoButtons();
    updateLayerTree();
  }

  function updateUndoRedoButtons() {
    btnUndo.disabled = historyIndex <= 0;
    btnRedo.disabled = historyIndex >= historyStack.length - 1;
  }

  btnUndo.addEventListener('click', () => {
    if (historyIndex > 0) {
      historyIndex--;
      engine2D.setState(historyStack[historyIndex]);
      updateUndoRedoButtons();
      updateLayerTree();
    }
  });

  btnRedo.addEventListener('click', () => {
    if (historyIndex < historyStack.length - 1) {
      historyIndex++;
      engine2D.setState(historyStack[historyIndex]);
      updateUndoRedoButtons();
      updateLayerTree();
    }
  });

  // 1-Click Auto Align Trigger
  btnAutoAlign.addEventListener('click', () => {
    engine2D.autoAlignAll();
  });

  // Inspector Binding & Selected Object Callback
  function onObjectSelected(obj) {
    if (!obj) {
      inspectorEmpty.classList.remove('hidden');
      inspectorForm.classList.add('hidden');
      badgeSelectedType.innerText = 'NONE';
      return;
    }

    inspectorEmpty.classList.add('hidden');
    inspectorForm.classList.remove('hidden');
    badgeSelectedType.innerText = obj.type;

    inputText.value = obj.text || '';
    inputX.value = obj.x || 0;
    inputY.value = obj.y || 0;
    inputW.value = obj.w || 100;
    inputH.value = obj.h || 40;
    inputBgColor.value = obj.bgColor && obj.bgColor.startsWith('#') ? obj.bgColor : '#7c3aed';
    inputTextColor.value = obj.textColor || '#ffffff';
    inputRadius.value = obj.radius || 0;
    inputPadding.value = obj.padding || 0;

    valRadius.innerText = `${inputRadius.value}px`;
    valPadding.innerText = `${inputPadding.value}px`;
  }

  // Live Inspector Updates back to engine
  function syncInspectorToEngine() {
    const props = {
      text: inputText.value,
      x: parseInt(inputX.value) || 0,
      y: parseInt(inputY.value) || 0,
      w: parseInt(inputW.value) || 100,
      h: parseInt(inputH.value) || 40,
      bgColor: inputBgColor.value,
      textColor: inputTextColor.value,
      radius: parseInt(inputRadius.value) || 0,
      padding: parseInt(inputPadding.value) || 0
    };

    valRadius.innerText = `${props.radius}px`;
    valPadding.innerText = `${props.padding}px`;

    if (activeMode === '3d') {
      engine3D.updateSelectedTransform(props);
    } else {
      engine2D.updateSelectedProps(props);
    }
  }

  [inputText, inputX, inputY, inputW, inputH, inputBgColor, inputTextColor, inputRadius, inputPadding].forEach(inp => {
    inp.addEventListener('input', syncInspectorToEngine);
  });

  document.getElementById('btn-delete-elem').addEventListener('click', () => engine2D.deleteSelected());
  document.getElementById('btn-duplicate-elem').addEventListener('click', () => engine2D.duplicateSelected());

  // Layer Tree UI Update
  function updateLayerTree() {
    const layerTree = document.getElementById('layer-tree');
    const layerCount = document.getElementById('layer-count');
    layerTree.innerHTML = '';

    const currentElems = engine2D.elements;
    layerCount.innerText = currentElems.length;

    currentElems.forEach((elem) => {
      const item = document.createElement('div');
      item.className = `p-2 rounded bg-surface-2 hover:bg-border-color cursor-pointer flex items-center justify-between text-xs ${elem.id === engine2D.selectedId ? 'border border-accent text-accent' : 'text-slate-300'}`;
      item.innerHTML = `<span class="font-medium">${elem.type}</span> <span class="text-[10px] text-slate-500 font-mono">${elem.id}</span>`;
      item.addEventListener('click', () => engine2D.selectElement(elem.id));
      layerTree.appendChild(item);
    });
  }

  // Keyboard Shortcuts (Ctrl+Z, Ctrl+Y, Delete)
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    if (e.ctrlKey && e.key === 'z') {
      e.preventDefault();
      btnUndo.click();
    } else if (e.ctrlKey && e.key === 'y') {
      e.preventDefault();
      btnRedo.click();
    } else if (e.key === 'Delete') {
      engine2D.deleteSelected();
    }
  });

  // EXPORT MODAL MANAGEMENT
  let exportExportType = 'html'; // 'html' or 'angular'

  function renderExportFiles() {
    const elements = engine2D.elements;
    activeFiles = exportExportType === 'angular' 
      ? CodeExporter.generateAngularComponent(elements) 
      : CodeExporter.generateHTMLPackage(elements);

    fileListContainer.innerHTML = '';
    const keys = Object.keys(activeFiles);
    selectedFileKey = keys[0];

    keys.forEach(fileKey => {
      const btn = document.createElement('button');
      btn.className = `w-full text-left px-3 py-2 rounded text-xs transition-colors flex items-center gap-2 ${fileKey === selectedFileKey ? 'bg-primary text-white font-bold' : 'text-slate-400 hover:text-white hover:bg-surface-2'}`;
      btn.innerHTML = `<i data-lucide="file" class="w-3.5 h-3.5"></i> ${fileKey}`;
      btn.addEventListener('click', () => {
        selectedFileKey = fileKey;
        renderExportFiles();
      });
      fileListContainer.appendChild(btn);
    });

    activeFileTitle.innerText = selectedFileKey;
    codePreview.textContent = activeFiles[selectedFileKey] || '';
    if (window.lucide) lucide.createIcons();
  }

  btnExportModal.addEventListener('click', () => {
    modalExport.classList.remove('hidden');
    renderExportFiles();
  });

  btnCloseModal.addEventListener('click', () => {
    modalExport.classList.add('hidden');
  });

  tabExportHTML.addEventListener('click', () => {
    exportExportType = 'html';
    tabExportHTML.classList.add('active');
    tabExportAngular.classList.remove('active');
    renderExportFiles();
  });

  tabExportAngular.addEventListener('click', () => {
    exportExportType = 'angular';
    tabExportAngular.classList.add('active');
    tabExportHTML.classList.remove('active');
    renderExportFiles();
  });

  btnCopyCode.addEventListener('click', () => {
    const textToCopy = activeFiles[selectedFileKey];
    navigator.clipboard.writeText(textToCopy).then(() => {
      btnCopyCode.innerText = 'Copied!';
      setTimeout(() => {
        btnCopyCode.innerHTML = `<i data-lucide="copy" class="w-3.5 h-3.5"></i> Copy Code`;
        if (window.lucide) lucide.createIcons();
      }, 1500);
    });
  });

  // ZIP Download Generator
  btnDownloadZip.addEventListener('click', () => {
    if (typeof JSZip === 'undefined') {
      alert('JSZip library loading...');
      return;
    }

    const zip = new JSZip();
    Object.keys(activeFiles).forEach(fileName => {
      zip.file(fileName, activeFiles[fileName]);
    });

    zip.generateAsync({ type: 'blob' }).then((content) => {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(content);
      link.download = exportExportType === 'angular' ? 'aura-angular-component.zip' : 'aura-html-website.zip';
      link.click();
    });
  });

  // Push initial default state into history
  onStatePush(engine2D.getState());
});