/**
 * SpriteForge AI - Pixel Frame Manipulation & Touch Drawing Engine
 */

window.SpriteEditor = (() => {
  function cloneImageData(imgData) {
    return new ImageData(
      new Uint8ClampedArray(imgData.data),
      imgData.width,
      imgData.height
    );
  }

  function createEmptyFrame(width, height) {
    return new ImageData(width, height);
  }

  function hexToRgba(hex) {
    const clean = hex.replace("#", "");
    const r = parseInt(clean.substring(0, 2), 16) || 0;
    const g = parseInt(clean.substring(2, 4), 16) || 0;
    const b = parseInt(clean.substring(4, 6), 16) || 0;
    return [r, g, b, 255];
  }

  function rgbaToHex(r, g, b) {
    const toHex = (n) => n.toString(16).padStart(2, "0");
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
  }

  function setPixel(imgData, x, y, rgba) {
    if (x < 0 || x >= imgData.width || y < 0 || y >= imgData.height) return false;
    const idx = (y * imgData.width + x) * 4;
    if (
      imgData.data[idx] === rgba[0] &&
      imgData.data[idx + 1] === rgba[1] &&
      imgData.data[idx + 2] === rgba[2] &&
      imgData.data[idx + 3] === rgba[3]
    ) {
      return false;
    }
    imgData.data[idx] = rgba[0];
    imgData.data[idx + 1] = rgba[1];
    imgData.data[idx + 2] = rgba[2];
    imgData.data[idx + 3] = rgba[3];
    return true;
  }

  function getPixel(imgData, x, y) {
    if (x < 0 || x >= imgData.width || y < 0 || y >= imgData.height) return [0, 0, 0, 0];
    const idx = (y * imgData.width + x) * 4;
    return [
      imgData.data[idx],
      imgData.data[idx + 1],
      imgData.data[idx + 2],
      imgData.data[idx + 3]
    ];
  }

  function floodFill(imgData, startX, startY, fillRgba) {
    const { width, height, data } = imgData;
    if (startX < 0 || startX >= width || startY < 0 || startY >= height) return;

    const target = getPixel(imgData, startX, startY);
    if (
      target[0] === fillRgba[0] &&
      target[1] === fillRgba[1] &&
      target[2] === fillRgba[2] &&
      target[3] === fillRgba[3]
    ) {
      return;
    }

    const stack = [[startX, startY]];
    const visited = new Uint8Array(width * height);

    while (stack.length > 0) {
      const [x, y] = stack.pop();
      if (x < 0 || x >= width || y < 0 || y >= height) continue;
      const pos = y * width + x;
      if (visited[pos]) continue;
      visited[pos] = 1;

      const idx = pos * 4;
      if (
        data[idx] === target[0] &&
        data[idx + 1] === target[1] &&
        data[idx + 2] === target[2] &&
        data[idx + 3] === target[3]
      ) {
        data[idx] = fillRgba[0];
        data[idx + 1] = fillRgba[1];
        data[idx + 2] = fillRgba[2];
        data[idx + 3] = fillRgba[3];
        stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
      }
    }
  }

  function flipHorizontal(imgData) {
    const { width, height, data } = imgData;
    const out = new ImageData(width, height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const src = (y * width + x) * 4;
        const dst = (y * width + (width - 1 - x)) * 4;
        out.data[dst] = data[src];
        out.data[dst + 1] = data[src + 1];
        out.data[dst + 2] = data[src + 2];
        out.data[dst + 3] = data[src + 3];
      }
    }
    return out;
  }

  function flipVertical(imgData) {
    const { width, height, data } = imgData;
    const out = new ImageData(width, height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const src = (y * width + x) * 4;
        const dst = ((height - 1 - y) * width + x) * 4;
        out.data[dst] = data[src];
        out.data[dst + 1] = data[src + 1];
        out.data[dst + 2] = data[src + 2];
        out.data[dst + 3] = data[src + 3];
      }
    }
    return out;
  }

  function nudge(imgData, dx, dy) {
    const { width, height, data } = imgData;
    const out = new ImageData(width, height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
          const src = (y * width + x) * 4;
          const dst = (ny * width + nx) * 4;
          out.data[dst] = data[src];
          out.data[dst + 1] = data[src + 1];
          out.data[dst + 2] = data[src + 2];
          out.data[dst + 3] = data[src + 3];
        }
      }
    }
    return out;
  }

  return {
    cloneImageData,
    createEmptyFrame,
    hexToRgba,
    rgbaToHex,
    setPixel,
    getPixel,
    floodFill,
    flipHorizontal,
    flipVertical,
    nudge
  };
})();
