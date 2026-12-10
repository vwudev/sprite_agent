/**
 * SpriteForge AI - Main Application State, Timeline, Animation Loop & Export
 */

(() => {
  const state = {
    sourceImage: null,
    sheetWidth: 256,
    sheetHeight: 64,
    cols: 4,
    rows: 1,
    frameWidth: 64,
    frameHeight: 64,
    sliceMode: "count", // "count" | "size"
    frames: [], // Array<ImageData>
    activeIndex: 0,
    clipboard: null,
    undoStack: [], // Array<{ frames: ImageData[], activeIndex: number, cols: number, rows: number }>

    // Playback state
    isPlaying: true,
    fps: 10,
    zoom: 4,
    playMode: "loop", // "loop" | "pingpong" | "once"
    pingPongDir: 1,
    lastTick: 0,
    showGridOverlay: true,
    onionSkin: false,
    checkerBg: true,

    // Editor state
    tool: "pen", // "pen" | "eraser" | "picker" | "fill"
    brushColor: "#FF4D6D",
    isDrawing: false
  };

  // DOM References
  const dom = {
    fileInput: document.getElementById("fileInput"),
    btnDemoSprite: document.getElementById("btnDemoSprite"),
    tabBtns: document.querySelectorAll(".tab-btn"),
    tabPanels: document.querySelectorAll(".tab-panel"),

    // Preview
    previewViewport: document.getElementById("previewViewport"),
    previewCanvas: document.getElementById("previewCanvas"),
    frameIndicator: document.getElementById("frameIndicator"),
    btnToggleGridOverlay: document.getElementById("btnToggleGridOverlay"),
    btnToggleOnion: document.getElementById("btnToggleOnion"),
    btnToggleBg: document.getElementById("btnToggleBg"),
    btnPrevFrame: document.getElementById("btnPrevFrame"),
    btnPlayPause: document.getElementById("btnPlayPause"),
    btnNextFrame: document.getElementById("btnNextFrame"),
    playModeSelect: document.getElementById("playModeSelect"),
    fpsRange: document.getElementById("fpsRange"),
    fpsValue: document.getElementById("fpsValue"),
    zoomRange: document.getElementById("zoomRange"),
    zoomValue: document.getElementById("zoomValue"),

    // Grid slicing
    sliceByCountBtn: document.getElementById("sliceByCountBtn"),
    sliceBySizeBtn: document.getElementById("sliceBySizeBtn"),
    sliceByCountGroup: document.getElementById("sliceByCountGroup"),
    sliceBySizeGroup: document.getElementById("sliceBySizeGroup"),
    colsInput: document.getElementById("colsInput"),
    rowsInput: document.getElementById("rowsInput"),
    frameWInput: document.getElementById("frameWInput"),
    frameHInput: document.getElementById("frameHInput"),
    sheetInfoText: document.getElementById("sheetInfoText"),
    btnApplyGrid: document.getElementById("btnApplyGrid"),

    // Editor
    editorCanvas: document.getElementById("editorCanvas"),
    editorFrameLabel: document.getElementById("editorFrameLabel"),
    btnEditorOnion: document.getElementById("btnEditorOnion"),
    btnUndo: document.getElementById("btnUndo"),
    toolBtns: document.querySelectorAll(".tool-btn"),
    brushColor: document.getElementById("brushColor"),
    colorHexLabel: document.getElementById("colorHexLabel"),
    nudgeBtns: document.querySelectorAll(".btn-nudge"),
    btnFlipH: document.getElementById("btnFlipH"),
    btnFlipV: document.getElementById("btnFlipV"),
    btnCopyFrame: document.getElementById("btnCopyFrame"),
    btnPasteFrame: document.getElementById("btnPasteFrame"),
    btnDuplicateFrame: document.getElementById("btnDuplicateFrame"),
    btnClearFrame: document.getElementById("btnClearFrame"),

    // Agent
    promptChips: document.querySelectorAll(".prompt-chip"),
    agentCommandInput: document.getElementById("agentCommandInput"),
    applyAllFramesChk: document.getElementById("applyAllFramesChk"),
    btnRunAgent: document.getElementById("btnRunAgent"),
    agentLog: document.getElementById("agentLog"),
    apiKeyInput: document.getElementById("apiKeyInput"),
    btnSaveApiKey: document.getElementById("btnSaveApiKey"),
    btnClearApiKey: document.getElementById("btnClearApiKey"),
    apiKeyStatus: document.getElementById("apiKeyStatus"),

    // Export
    exportFilename: document.getElementById("exportFilename"),
    btnExportPng: document.getElementById("btnExportPng"),
    btnExportJson: document.getElementById("btnExportJson"),
    jsonPreviewBox: document.getElementById("jsonPreviewBox"),
    btnCopyJson: document.getElementById("btnCopyJson"),

    // Timeline
    timelineStrip: document.getElementById("timelineStrip"),
    timelineCount: document.getElementById("timelineCount"),
    activeFrameCoords: document.getElementById("activeFrameCoords")
  };

  /* ========================================================================
     1. Demo Pixel Sprite Generator (64x64 Knight Slime Idle - 4 Frames)
     ======================================================================== */
  function createDemoSpriteSheet() {
    const fw = 64;
    const fh = 64;
    const cols = 4;
    const rows = 1;
    const offCanvas = document.createElement("canvas");
    offCanvas.width = fw * cols;
    offCanvas.height = fh * rows;
    const ctx = offCanvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    const bounceOffsets = [0, -2, -4, -1];
    const squashW = [0, 1, 2, -1];

    for (let i = 0; i < cols; i++) {
      const ox = i * fw;
      const by = bounceOffsets[i];
      const sw = squashW[i];

      // Shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
      ctx.fillRect(ox + 20, 54, 24, 4);

      // Slime body
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(ox + 18 - sw, 26 + by, 28 + sw * 2, 26 - by);
      ctx.fillStyle = "#0284c7";
      ctx.fillRect(ox + 18 - sw, 44, 28 + sw * 2, 8);

      // Highlight
      ctx.fillStyle = "#bae6fd";
      ctx.fillRect(ox + 22 - sw, 29 + by, 8, 4);

      // Visor / Eyes
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(ox + 22, 34 + by, 20, 6);
      ctx.fillStyle = "#facc15";
      ctx.fillRect(ox + 25, 36 + by, 4, 3);
      ctx.fillRect(ox + 35, 36 + by, 4, 3);

      // Pixel Crown
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(ox + 24, 20 + by, 16, 6);
      ctx.fillRect(ox + 24, 17 + by, 3, 3);
      ctx.fillRect(ox + 30, 16 + by, 4, 4);
      ctx.fillRect(ox + 37, 17 + by, 3, 3);
    }

    state.sourceImage = offCanvas;
    state.sheetWidth = offCanvas.width;
    state.sheetHeight = offCanvas.height;
    state.cols = 4;
    state.rows = 1;
    state.frameWidth = 64;
    state.frameHeight = 64;
    dom.colsInput.value = 4;
    dom.rowsInput.value = 1;
    dom.frameWInput.value = 64;
    dom.frameHInput.value = 64;

    sliceFromSource();
    logAgent("Đã nạp Sprite mẫu 64×64px (4 frames).", "system");
  }

  /* ========================================================================
     2. Image Loading & Grid Slicing
     ======================================================================== */
  function handleFileUpload(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        state.sourceImage = img;
        state.sheetWidth = img.width;
        state.sheetHeight = img.height;

        // Auto guess sensible grid if square frames fit horizontally
        if (img.width >= img.height && img.width % img.height === 0) {
          state.cols = Math.max(1, img.width / img.height);
          state.rows = 1;
          state.frameWidth = img.height;
          state.frameHeight = img.height;
        } else {
          state.frameWidth = Math.max(1, Math.floor(img.width / state.cols));
          state.frameHeight = Math.max(1, Math.floor(img.height / state.rows));
        }

        dom.colsInput.value = state.cols;
        dom.rowsInput.value = state.rows;
        dom.frameWInput.value = state.frameWidth;
        dom.frameHInput.value = state.frameHeight;
        dom.exportFilename.value = file.name.replace(/\.[^/.]+$/, "") + "_edited";

        state.undoStack = [];
        updateUndoBtn();
        sliceFromSource();
        logAgent(`Đã tải ảnh "${file.name}" (${img.width}×${img.height}px).`, "success");
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  function sliceFromSource() {
    if (!state.sourceImage) return;

    if (state.sliceMode === "count") {
      state.cols = Math.max(1, parseInt(dom.colsInput.value, 10) || 1);
      state.rows = Math.max(1, parseInt(dom.rowsInput.value, 10) || 1);
      state.frameWidth = Math.max(1, Math.floor(state.sheetWidth / state.cols));
      state.frameHeight = Math.max(1, Math.floor(state.sheetHeight / state.rows));
      dom.frameWInput.value = state.frameWidth;
      dom.frameHInput.value = state.frameHeight;
    } else {
      state.frameWidth = Math.max(1, parseInt(dom.frameWInput.value, 10) || 64);
      state.frameHeight = Math.max(1, parseInt(dom.frameHInput.value, 10) || 64);
      state.cols = Math.max(1, Math.floor(state.sheetWidth / state.frameWidth));
      state.rows = Math.max(1, Math.floor(state.sheetHeight / state.frameHeight));
      dom.colsInput.value = state.cols;
      dom.rowsInput.value = state.rows;
    }

    const off = document.createElement("canvas");
    off.width = state.sheetWidth;
    off.height = state.sheetHeight;
    const ctx = off.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(state.sourceImage, 0, 0);

    const extracted = [];
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        const sx = c * state.frameWidth;
        const sy = r * state.frameHeight;
        extracted.push(ctx.getImageData(sx, sy, state.frameWidth, state.frameHeight));
      }
    }

    state.frames = extracted;
    state.activeIndex = 0;
    refreshAllUI();
  }

  /* ========================================================================
     3. Undo Snapshot System
     ======================================================================== */
  function pushUndo() {
    const snapshot = {
      frames: state.frames.map((f) => SpriteEditor.cloneImageData(f)),
      activeIndex: state.activeIndex,
      cols: state.cols,
      rows: state.rows
    };
    state.undoStack.push(snapshot);
    if (state.undoStack.length > 25) state.undoStack.shift();
    updateUndoBtn();
  }

  function undo() {
    if (state.undoStack.length === 0) return;
    const prev = state.undoStack.pop();
    state.frames = prev.frames;
    state.activeIndex = Math.min(prev.activeIndex, state.frames.length - 1);
    state.cols = prev.cols;
    state.rows = prev.rows;
    updateUndoBtn();
    refreshAllUI();
  }

  function updateUndoBtn() {
    dom.btnUndo.disabled = state.undoStack.length === 0;
  }

  /* ========================================================================
     4. Rendering: Preview Canvas, Editor Canvas & Timeline Thumbnails
     ======================================================================== */
  function drawImageDataToCanvas(ctx, imgData, targetW, targetH, alpha = 1) {
    const tmp = document.createElement("canvas");
    tmp.width = imgData.width;
    tmp.height = imgData.height;
    tmp.getContext("2d").putImageData(imgData, 0, 0);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = alpha;
    ctx.drawImage(tmp, 0, 0, targetW, targetH);
    ctx.restore();
  }

  function renderPreviewCanvas() {
    if (state.frames.length === 0) return;
    const canvas = dom.previewCanvas;
    const ctx = canvas.getContext("2d");

    const scale = state.zoom;
    const w = state.frameWidth * scale;
    const h = state.frameHeight * scale;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    ctx.clearRect(0, 0, w, h);

    // Onion Skinning (previous frame ghost)
    if (state.onionSkin && state.frames.length > 1) {
      const prevIdx = (state.activeIndex - 1 + state.frames.length) % state.frames.length;
      drawImageDataToCanvas(ctx, state.frames[prevIdx], w, h, 0.28);
    }

    // Current frame
    const current = state.frames[state.activeIndex];
    if (current) {
      drawImageDataToCanvas(ctx, current, w, h, 1);
    }

    // Pixel grid overlay when zoomed >= 4x
    if (state.showGridOverlay && scale >= 4) {
      ctx.save();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
      ctx.lineWidth = 1;
      for (let x = 0; x <= state.frameWidth; x++) {
        ctx.beginPath();
        ctx.moveTo(x * scale + 0.5, 0);
        ctx.lineTo(x * scale + 0.5, h);
        ctx.stroke();
      }
      for (let y = 0; y <= state.frameHeight; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * scale + 0.5);
        ctx.lineTo(w, y * scale + 0.5);
        ctx.stroke();
      }
      ctx.restore();
    }

    dom.frameIndicator.textContent = `Frame ${state.activeIndex + 1} / ${state.frames.length}`;
  }

  function renderEditorCanvas() {
    if (state.frames.length === 0) return;
    const canvas = dom.editorCanvas;
    const ctx = canvas.getContext("2d");

    // Fit nicely into 240px box while maintaining integer pixel scale
    const scale = Math.max(2, Math.floor(240 / Math.max(state.frameWidth, state.frameHeight)));
    const w = state.frameWidth * scale;
    const h = state.frameHeight * scale;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    ctx.clearRect(0, 0, w, h);

    if (state.onionSkin && state.frames.length > 1) {
      const prevIdx = (state.activeIndex - 1 + state.frames.length) % state.frames.length;
      drawImageDataToCanvas(ctx, state.frames[prevIdx], w, h, 0.25);
    }

    const current = state.frames[state.activeIndex];
    if (current) {
      drawImageDataToCanvas(ctx, current, w, h, 1);
    }

    // Fine pixel grid for editing
    if (scale >= 3) {
      ctx.save();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
      ctx.lineWidth = 1;
      for (let x = 0; x <= state.frameWidth; x++) {
        ctx.beginPath();
        ctx.moveTo(x * scale + 0.5, 0);
        ctx.lineTo(x * scale + 0.5, h);
        ctx.stroke();
      }
      for (let y = 0; y <= state.frameHeight; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * scale + 0.5);
        ctx.lineTo(w, y * scale + 0.5);
        ctx.stroke();
      }
      ctx.restore();
    }

    dom.editorFrameLabel.textContent = `Đang sửa: Frame #${state.activeIndex + 1}`;
  }

  function renderTimeline() {
    dom.timelineStrip.innerHTML = "";
    dom.timelineCount.textContent = state.frames.length;

    state.frames.forEach((frameData, idx) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "frame-thumb" + (idx === state.activeIndex ? " active" : "");
      item.setAttribute("role", "option");
      item.setAttribute("aria-selected", idx === state.activeIndex ? "true" : "false");

      const thumbCanvas = document.createElement("canvas");
      thumbCanvas.width = frameData.width;
      thumbCanvas.height = frameData.height;
      thumbCanvas.getContext("2d").putImageData(frameData, 0, 0);

      const label = document.createElement("span");
      label.textContent = `#${idx + 1}`;

      item.appendChild(thumbCanvas);
      item.appendChild(label);

      item.addEventListener("click", () => {
        state.activeIndex = idx;
        refreshAllUI();
      });

      dom.timelineStrip.appendChild(item);
    });

    const col = state.activeIndex % state.cols;
    const row = Math.floor(state.activeIndex / state.cols);
    dom.activeFrameCoords.textContent = `x:${col * state.frameWidth}, y:${row * state.frameHeight} (${state.frameWidth}×${state.frameHeight})`;
  }

  function updateMetadataAndJson() {
    const total = state.frames.length;
    const outCols = Math.min(state.cols, total) || 1;
    const outRows = Math.ceil(total / outCols) || 1;
    dom.sheetInfoText.textContent = `Sheet: ${outCols * state.frameWidth}×${outRows * state.frameHeight} px · Frame: ${state.frameWidth}×${state.frameHeight} px (${total} ô)`;

    const atlas = buildAtlasJson();
    dom.jsonPreviewBox.textContent = JSON.stringify(atlas, null, 2);
  }

  function refreshAllUI() {
    renderPreviewCanvas();
    renderEditorCanvas();
    renderTimeline();
    updateMetadataAndJson();
  }

  /* ========================================================================
     5. Animation Loop (FPS, Loop, Ping-Pong, Once)
     ======================================================================== */
  function stepAnimation(timestamp) {
    if (state.isPlaying && state.frames.length > 1) {
      const interval = 1000 / state.fps;
      if (timestamp - state.lastTick >= interval) {
        state.lastTick = timestamp;

        if (state.playMode === "loop") {
          state.activeIndex = (state.activeIndex + 1) % state.frames.length;
        } else if (state.playMode === "pingpong") {
          let next = state.activeIndex + state.pingPongDir;
          if (next >= state.frames.length) {
            state.pingPongDir = -1;
            next = Math.max(0, state.frames.length - 2);
          } else if (next < 0) {
            state.pingPongDir = 1;
            next = Math.min(state.frames.length - 1, 1);
          }
          state.activeIndex = next;
        } else if (state.playMode === "once") {
          if (state.activeIndex < state.frames.length - 1) {
            state.activeIndex++;
          } else {
            state.isPlaying = false;
            dom.btnPlayPause.textContent = "▶ Phát";
          }
        }

        renderPreviewCanvas();
        highlightActiveTimelineThumb();
      }
    }
    requestAnimationFrame(stepAnimation);
  }

  function highlightActiveTimelineThumb() {
    const thumbs = dom.timelineStrip.querySelectorAll(".frame-thumb");
    thumbs.forEach((el, idx) => {
      el.classList.toggle("active", idx === state.activeIndex);
    });
  }

  /* ========================================================================
     6. Touch & Pointer Pixel Drawing on Editor Canvas
     ======================================================================== */
  function getPixelCoordsFromEvent(e) {
    const rect = dom.editorCanvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const normX = (clientX - rect.left) / rect.width;
    const normY = (clientY - rect.top) / rect.height;
    const px = Math.floor(normX * state.frameWidth);
    const py = Math.floor(normY * state.frameHeight);
    return {
      x: Math.max(0, Math.min(state.frameWidth - 1, px)),
      y: Math.max(0, Math.min(state.frameHeight - 1, py))
    };
  }

  function applyBrushAt(px, py) {
    const frame = state.frames[state.activeIndex];
    if (!frame) return;

    if (state.tool === "pen") {
      const rgba = SpriteEditor.hexToRgba(state.brushColor);
      if (SpriteEditor.setPixel(frame, px, py, rgba)) {
        renderEditorCanvas();
        renderPreviewCanvas();
      }
    } else if (state.tool === "eraser") {
      if (SpriteEditor.setPixel(frame, px, py, [0, 0, 0, 0])) {
        renderEditorCanvas();
        renderPreviewCanvas();
      }
    } else if (state.tool === "picker") {
      const [r, g, b, a] = SpriteEditor.getPixel(frame, px, py);
      if (a > 0) {
        const hex = SpriteEditor.rgbaToHex(r, g, b);
        state.brushColor = hex;
        dom.brushColor.value = hex;
        dom.colorHexLabel.textContent = hex;
      }
    } else if (state.tool === "fill") {
      const rgba = SpriteEditor.hexToRgba(state.brushColor);
      SpriteEditor.floodFill(frame, px, py, rgba);
      refreshAllUI();
    }
  }

  /* ========================================================================
     7. AI Agent Execution & LocalStorage API Key
     ======================================================================== */
  function logAgent(message, type = "system") {
    const div = document.createElement("div");
    div.className = `log-item ${type}`;
    const time = new Date().toLocaleTimeString("vi-VN", { hour12: false });
    div.textContent = `[${time}] ${message}`;
    dom.agentLog.prepend(div);
  }

  function executeAgentCommand() {
    const rawCmd = dom.agentCommandInput.value;
    const parsed = SpriteAgent.parseCommand(rawCmd);

    if (parsed.action === "unknown") {
      logAgent(parsed.message, "warn");
      return;
    }

    pushUndo();
    const applyAll = dom.applyAllFramesChk.checked;
    const targets = applyAll
      ? state.frames.map((_, i) => i)
      : [state.activeIndex];

    if (parsed.action === "remove_bg") {
      targets.forEach((idx) => {
        state.frames[idx] = SpriteAgent.removeBackground(state.frames[idx]);
      });
      logAgent(`Hoàn tất: ${parsed.label} (${targets.length} frame).`, "success");
    } else if (parsed.action === "center_bbox") {
      targets.forEach((idx) => {
        state.frames[idx] = SpriteAgent.alignByBoundingBox(state.frames[idx], false);
      });
      logAgent(`Hoàn tất: ${parsed.label} (${targets.length} frame).`, "success");
    } else if (parsed.action === "align_bottom") {
      targets.forEach((idx) => {
        state.frames[idx] = SpriteAgent.alignByBoundingBox(state.frames[idx], true);
      });
      logAgent(`Hoàn tất: ${parsed.label} (${targets.length} frame).`, "success");
    } else if (parsed.action === "outline") {
      targets.forEach((idx) => {
        state.frames[idx] = SpriteAgent.addPixelOutline(state.frames[idx], parsed.color);
      });
      logAgent(`Hoàn tất: ${parsed.label} (${targets.length} frame).`, "success");
    } else if (parsed.action === "inbetween") {
      if (state.frames.length < 2) {
        logAgent("Cần ít nhất 2 frame để tạo chuyển tiếp.", "warn");
        return;
      }
      const idxA = state.activeIndex;
      const idxB = (idxA + 1) % state.frames.length;
      const midFrame = SpriteAgent.generateInbetween(state.frames[idxA], state.frames[idxB]);
      state.frames.splice(idxA + 1, 0, midFrame);
      state.activeIndex = idxA + 1;
      logAgent(`Đã chèn Frame chuyển tiếp #${idxA + 2} giữa #${idxA + 1} và #${idxB + 1}.`, "success");
    }

    refreshAllUI();
  }

  function initApiKeyUI() {
    const saved = SpriteAgent.getApiKey();
    if (saved) {
      dom.apiKeyInput.value = saved;
      dom.apiKeyStatus.textContent = "Đã lưu API Key an toàn trong localStorage.";
    }
  }

  /* ========================================================================
     8. Export PNG Sprite Sheet & JSON Atlas Metadata
     ======================================================================== */
  function buildAtlasJson() {
    const total = state.frames.length;
    const outCols = Math.min(state.cols, total) || 1;
    const outRows = Math.ceil(total / outCols) || 1;
    const sheetW = outCols * state.frameWidth;
    const sheetH = outRows * state.frameHeight;

    const framesObj = {};
    state.frames.forEach((_, idx) => {
      const c = idx % outCols;
      const r = Math.floor(idx / outCols);
      framesObj[`frame_${idx}`] = {
        index: idx,
        frame: {
          x: c * state.frameWidth,
          y: r * state.frameHeight,
          w: state.frameWidth,
          h: state.frameHeight
        },
        pivot: { x: 0.5, y: 1.0 }
      };
    });

    return {
      meta: {
        app: "SpriteForge AI",
        version: "1.0.0",
        image: `${(dom.exportFilename.value || "spriteforge_sheet").trim()}.png`,
        format: "RGBA8888",
        size: { w: sheetW, h: sheetH },
        grid: { cols: outCols, rows: outRows },
        fps: state.fps
      },
      frames: framesObj
    };
  }

  function exportPngSheet() {
    if (state.frames.length === 0) return;
    const total = state.frames.length;
    const outCols = Math.min(state.cols, total) || 1;
    const outRows = Math.ceil(total / outCols) || 1;

    const outCanvas = document.createElement("canvas");
    outCanvas.width = outCols * state.frameWidth;
    outCanvas.height = outRows * state.frameHeight;
    const ctx = outCanvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    state.frames.forEach((imgData, idx) => {
      const c = idx % outCols;
      const r = Math.floor(idx / outCols);
      ctx.putImageData(imgData, c * state.frameWidth, r * state.frameHeight);
    });

    const filename = `${(dom.exportFilename.value || "spriteforge_sheet").trim()}.png`;
    outCanvas.toBlob((blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    }, "image/png");
  }

  function exportJsonAtlas() {
    const jsonStr = JSON.stringify(buildAtlasJson(), null, 2);
    const filename = `${(dom.exportFilename.value || "spriteforge_sheet").trim()}.json`;
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  /* ========================================================================
     9. Bind All Event Listeners
     ======================================================================== */
  function bindEvents() {
    // Upload & Demo
    dom.fileInput.addEventListener("change", (e) => handleFileUpload(e.target.files[0]));
    dom.btnDemoSprite.addEventListener("click", createDemoSpriteSheet);

    // Tabs
    dom.tabBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.tab;
        dom.tabBtns.forEach((b) => {
          b.classList.toggle("active", b === btn);
          b.setAttribute("aria-selected", b === btn ? "true" : "false");
        });
        dom.tabPanels.forEach((panel) => {
          panel.classList.toggle("active", panel.id === `tab-${target}`);
        });
        if (target === "editor") {
          state.isPlaying = false;
          dom.btnPlayPause.textContent = "▶ Phát";
          renderEditorCanvas();
        } else if (target === "export") {
          updateMetadataAndJson();
        }
      });
    });

    // Stage Toggles
    dom.btnToggleGridOverlay.addEventListener("click", () => {
      state.showGridOverlay = !state.showGridOverlay;
      dom.btnToggleGridOverlay.classList.toggle("active", state.showGridOverlay);
      renderPreviewCanvas();
    });

    const toggleOnion = () => {
      state.onionSkin = !state.onionSkin;
      dom.btnToggleOnion.classList.toggle("active", state.onionSkin);
      dom.btnEditorOnion.classList.toggle("active", state.onionSkin);
      renderPreviewCanvas();
      renderEditorCanvas();
    };
    dom.btnToggleOnion.addEventListener("click", toggleOnion);
    dom.btnEditorOnion.addEventListener("click", toggleOnion);

    dom.btnToggleBg.addEventListener("click", () => {
      state.checkerBg = !state.checkerBg;
      dom.btnToggleBg.classList.toggle("active", state.checkerBg);
      dom.previewViewport.classList.toggle("checker-bg", state.checkerBg);
    });

    // Playback Controls
    dom.btnPlayPause.addEventListener("click", () => {
      state.isPlaying = !state.isPlaying;
      dom.btnPlayPause.textContent = state.isPlaying ? "⏸ Tạm dừng" : "▶ Phát";
    });

    dom.btnPrevFrame.addEventListener("click", () => {
      state.isPlaying = false;
      dom.btnPlayPause.textContent = "▶ Phát";
      state.activeIndex = (state.activeIndex - 1 + state.frames.length) % state.frames.length;
      refreshAllUI();
    });

    dom.btnNextFrame.addEventListener("click", () => {
      state.isPlaying = false;
      dom.btnPlayPause.textContent = "▶ Phát";
      state.activeIndex = (state.activeIndex + 1) % state.frames.length;
      refreshAllUI();
    });

    dom.playModeSelect.addEventListener("change", (e) => {
      state.playMode = e.target.value;
    });

    dom.fpsRange.addEventListener("input", (e) => {
      state.fps = parseInt(e.target.value, 10);
      dom.fpsValue.textContent = state.fps;
    });

    dom.zoomRange.addEventListener("input", (e) => {
      state.zoom = parseInt(e.target.value, 10);
      dom.zoomValue.textContent = `${state.zoom}x`;
      renderPreviewCanvas();
    });

    // Slicing mode
    dom.sliceByCountBtn.addEventListener("click", () => {
      state.sliceMode = "count";
      dom.sliceByCountBtn.classList.add("active");
      dom.sliceBySizeBtn.classList.remove("active");
      dom.sliceByCountGroup.classList.remove("hidden");
      dom.sliceBySizeGroup.classList.add("hidden");
    });

    dom.sliceBySizeBtn.addEventListener("click", () => {
      state.sliceMode = "size";
      dom.sliceBySizeBtn.classList.add("active");
      dom.sliceByCountBtn.classList.remove("active");
      dom.sliceBySizeGroup.classList.remove("hidden");
      dom.sliceByCountGroup.classList.add("hidden");
    });

    dom.btnApplyGrid.addEventListener("click", sliceFromSource);

    // Editor Drawing Pointer/Touch Events
    const startDraw = (e) => {
      e.preventDefault();
      if (state.tool !== "picker") pushUndo();
      state.isDrawing = true;
      const { x, y } = getPixelCoordsFromEvent(e);
      applyBrushAt(x, y);
    };

    const moveDraw = (e) => {
      if (!state.isDrawing) return;
      e.preventDefault();
      if (state.tool === "fill") return;
      const { x, y } = getPixelCoordsFromEvent(e);
      applyBrushAt(x, y);
    };

    const endDraw = () => {
      if (state.isDrawing) {
        state.isDrawing = false;
        renderTimeline();
      }
    };

    dom.editorCanvas.addEventListener("mousedown", startDraw);
    dom.editorCanvas.addEventListener("mousemove", moveDraw);
    window.addEventListener("mouseup", endDraw);

    dom.editorCanvas.addEventListener("touchstart", startDraw, { passive: false });
    dom.editorCanvas.addEventListener("touchmove", moveDraw, { passive: false });
    window.addEventListener("touchend", endDraw);

    // Drawing Tool Selection
    dom.toolBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.tool = btn.dataset.tool;
        dom.toolBtns.forEach((b) => b.classList.toggle("active", b === btn));
      });
    });

    dom.brushColor.addEventListener("input", (e) => {
      state.brushColor = e.target.value.toUpperCase();
      dom.colorHexLabel.textContent = state.brushColor;
    });

    dom.btnUndo.addEventListener("click", undo);

    // Nudge X/Y
    dom.nudgeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const dx = parseInt(btn.dataset.dx, 10);
        const dy = parseInt(btn.dataset.dy, 10);
        pushUndo();
        state.frames[state.activeIndex] = SpriteEditor.nudge(
          state.frames[state.activeIndex],
          dx,
          dy
        );
        refreshAllUI();
      });
    });

    // Flip & Frame Operations
    dom.btnFlipH.addEventListener("click", () => {
      pushUndo();
      state.frames[state.activeIndex] = SpriteEditor.flipHorizontal(state.frames[state.activeIndex]);
      refreshAllUI();
    });

    dom.btnFlipV.addEventListener("click", () => {
      pushUndo();
      state.frames[state.activeIndex] = SpriteEditor.flipVertical(state.frames[state.activeIndex]);
      refreshAllUI();
    });

    dom.btnCopyFrame.addEventListener("click", () => {
      state.clipboard = SpriteEditor.cloneImageData(state.frames[state.activeIndex]);
      logAgent(`Đã Copy Frame #${state.activeIndex + 1} vào bộ nhớ tạm.`, "system");
    });

    dom.btnPasteFrame.addEventListener("click", () => {
      if (!state.clipboard) return;
      pushUndo();
      state.frames[state.activeIndex] = SpriteEditor.cloneImageData(state.clipboard);
      refreshAllUI();
    });

    dom.btnDuplicateFrame.addEventListener("click", () => {
      pushUndo();
      const copy = SpriteEditor.cloneImageData(state.frames[state.activeIndex]);
      state.frames.splice(state.activeIndex + 1, 0, copy);
      state.activeIndex += 1;
      refreshAllUI();
    });

    dom.btnClearFrame.addEventListener("click", () => {
      pushUndo();
      state.frames[state.activeIndex] = SpriteEditor.createEmptyFrame(
        state.frameWidth,
        state.frameHeight
      );
      refreshAllUI();
    });

    // AI Agent Events
    dom.promptChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        dom.agentCommandInput.value = chip.dataset.cmd;
        executeAgentCommand();
      });
    });

    dom.btnRunAgent.addEventListener("click", executeAgentCommand);

    dom.btnSaveApiKey.addEventListener("click", () => {
      const ok = SpriteAgent.saveApiKey(dom.apiKeyInput.value);
      dom.apiKeyStatus.textContent = ok
        ? "Đã lưu API Key vào localStorage."
        : "Đã xóa API Key trống.";
    });

    dom.btnClearApiKey.addEventListener("click", () => {
      SpriteAgent.clearApiKey();
      dom.apiKeyInput.value = "";
      dom.apiKeyStatus.textContent = "Đã xóa API Key khỏi localStorage.";
    });

    // Export Events
    dom.btnExportPng.addEventListener("click", exportPngSheet);
    dom.btnExportJson.addEventListener("click", exportJsonAtlas);
    dom.btnCopyJson.addEventListener("click", () => {
      navigator.clipboard.writeText(dom.jsonPreviewBox.textContent);
      dom.btnCopyJson.textContent = "Đã Copy!";
      setTimeout(() => (dom.btnCopyJson.textContent = "Copy JSON"), 1500);
    });
  }

  // Initialize Application
  bindEvents();
  initApiKeyUI();
  createDemoSpriteSheet();
  dom.btnPlayPause.textContent = "⏸ Tạm dừng";
  requestAnimationFrame(stepAnimation);
})();
