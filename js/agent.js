/**
 * SpriteForge AI - Local Pixel Processing & Vietnamese Command Agent
 * Chạy 100% cục bộ trên Canvas ImageData + hỗ trợ tùy chọn API Key trong localStorage.
 */

window.SpriteAgent = (() => {
  const STORAGE_KEY = "spriteforge_ai_api_key";

  function getApiKey() {
    return localStorage.getItem(STORAGE_KEY) || "";
  }

  function saveApiKey(key) {
    const trimmed = (key || "").trim();
    if (!trimmed) {
      localStorage.removeItem(STORAGE_KEY);
      return false;
    }
    localStorage.setItem(STORAGE_KEY, trimmed);
    return true;
  }

  function clearApiKey() {
    localStorage.removeItem(STORAGE_KEY);
  }

  /**
   * 1. Xóa nền tự động (Flood-fill từ 4 góc dựa theo màu góc trên-trái)
   */
  function removeBackground(imageData, tolerance = 24) {
    const { width, height, data } = imageData;
    const out = new ImageData(new Uint8ClampedArray(data), width, height);
    const d = out.data;

    // Lấy màu mẫu tại góc (0, 0)
    const bgR = d[0];
    const bgG = d[1];
    const bgB = d[2];
    const bgA = d[3];

    if (bgA === 0) return out; // Đã trong suốt sẵn

    const visited = new Uint8Array(width * height);
    const stack = [
      [0, 0],
      [width - 1, 0],
      [0, height - 1],
      [width - 1, height - 1]
    ];

    function colorMatch(idx) {
      if (d[idx + 3] === 0) return true;
      const dr = Math.abs(d[idx] - bgR);
      const dg = Math.abs(d[idx + 1] - bgG);
      const db = Math.abs(d[idx + 2] - bgB);
      return dr + dg + db <= tolerance * 3;
    }

    while (stack.length > 0) {
      const [x, y] = stack.pop();
      if (x < 0 || x >= width || y < 0 || y >= height) continue;
      const pos = y * width + x;
      if (visited[pos]) continue;
      visited[pos] = 1;

      const idx = pos * 4;
      if (colorMatch(idx)) {
        d[idx + 3] = 0;
        stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
      }
    }

    return out;
  }

  /**
   * Tính Bounding Box của các pixel không trong suốt
   */
  function getBoundingBox(imageData) {
    const { width, height, data } = imageData;
    let minX = width, minY = height, maxX = -1, maxY = -1;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const a = data[(y * width + x) * 4 + 3];
        if (a > 10) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX < minX || maxY < minY) return null;
    return {
      minX,
      minY,
      maxX,
      maxY,
      boxW: maxX - minX + 1,
      boxH: maxY - minY + 1
    };
  }

  /**
   * 2. Căn giữa nhân vật theo Bounding Box (hoặc căn đáy chân Foot Anchor)
   */
  function alignByBoundingBox(imageData, anchorBottom = false) {
    const { width, height, data } = imageData;
    const bbox = getBoundingBox(imageData);
    const out = new ImageData(width, height);
    if (!bbox) return out;

    const targetX = Math.floor((width - bbox.boxW) / 2);
    const targetY = anchorBottom
      ? height - bbox.boxH
      : Math.floor((height - bbox.boxH) / 2);

    for (let y = 0; y < bbox.boxH; y++) {
      for (let x = 0; x < bbox.boxW; x++) {
        const srcIdx = ((bbox.minY + y) * width + (bbox.minX + x)) * 4;
        const dstX = targetX + x;
        const dstY = targetY + y;
        if (dstX >= 0 && dstX < width && dstY >= 0 && dstY < height) {
          const dstIdx = (dstY * width + dstX) * 4;
          out.data[dstIdx] = data[srcIdx];
          out.data[dstIdx + 1] = data[srcIdx + 1];
          out.data[dstIdx + 2] = data[srcIdx + 2];
          out.data[dstIdx + 3] = data[srcIdx + 3];
        }
      }
    }

    return out;
  }

  /**
   * 3. Tạo frame chuyển tiếp (Inbetween) giữa 2 frame (Pixel-art nearest blend)
   */
  function generateInbetween(frameA, frameB) {
    const { width, height } = frameA;
    const out = new ImageData(width, height);
    const a = frameA.data;
    const b = frameB.data;
    const d = out.data;

    for (let i = 0; i < d.length; i += 4) {
      const aAlpha = a[i + 3];
      const bAlpha = b[i + 3];

      if (aAlpha > 128 && bAlpha > 128) {
        d[i] = Math.round((a[i] + b[i]) / 2);
        d[i + 1] = Math.round((a[i + 1] + b[i + 1]) / 2);
        d[i + 2] = Math.round((a[i + 2] + b[i + 2]) / 2);
        d[i + 3] = 255;
      } else if (aAlpha > 128 && bAlpha <= 128) {
        // Giữ nửa pixel theo mẫu checker để giữ chất pixel-art không bị mờ nhòe
        const px = (i / 4) % width;
        const py = Math.floor(i / 4 / width);
        if ((px + py) % 2 === 0) {
          d[i] = a[i];
          d[i + 1] = a[i + 1];
          d[i + 2] = a[i + 2];
          d[i + 3] = 255;
        }
      } else if (bAlpha > 128 && aAlpha <= 128) {
        const px = (i / 4) % width;
        const py = Math.floor(i / 4 / width);
        if ((px + py) % 2 === 1) {
          d[i] = b[i];
          d[i + 1] = b[i + 1];
          d[i + 2] = b[i + 2];
          d[i + 3] = 255;
        }
      }
    }

    return out;
  }

  /**
   * 4. Vẽ viền Outline 1px quanh nhân vật (4 hướng chính)
   */
  function addPixelOutline(imageData, hexColor = "#0a0a0f") {
    const { width, height, data } = imageData;
    const out = new ImageData(new Uint8ClampedArray(data), width, height);
    const d = out.data;

    const r = parseInt(hexColor.slice(1, 3), 16) || 10;
    const g = parseInt(hexColor.slice(3, 5), 16) || 10;
    const b = parseInt(hexColor.slice(5, 7), 16) || 15;

    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ];

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        if (data[idx + 3] > 20) continue; // Chỉ tô lên ô trống

        let touchesSprite = false;
        for (const [dx, dy] of dirs) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
            const nIdx = (ny * width + nx) * 4;
            if (data[nIdx + 3] > 20) {
              touchesSprite = true;
              break;
            }
          }
        }

        if (touchesSprite) {
          d[idx] = r;
          d[idx + 1] = g;
          d[idx + 2] = b;
          d[idx + 3] = 255;
        }
      }
    }

    return out;
  }

  /**
   * Phân tích câu lệnh tiếng Việt và điều phối hành động
   */
  function parseCommand(rawText) {
    const cmd = (rawText || "").toLowerCase().trim();
    if (!cmd) return { action: "unknown", message: "Vui lòng nhập câu lệnh tiếng Việt." };

    if (cmd.includes("xóa nền") || cmd.includes("tách nền") || cmd.includes("xoá nền")) {
      return { action: "remove_bg", label: "Xóa nền tự động theo góc" };
    }
    if (cmd.includes("đáy") || cmd.includes("chân") || cmd.includes("foot")) {
      return { action: "align_bottom", label: "Căn giữa ngang + chạm đáy chân" };
    }
    if (cmd.includes("căn giữa") || cmd.includes("bounding") || cmd.includes("trung tâm")) {
      return { action: "center_bbox", label: "Căn giữa theo Bounding Box" };
    }
    if (cmd.includes("inbetween") || cmd.includes("chuyển tiếp") || cmd.includes("trung gian")) {
      return { action: "inbetween", label: "Chèn frame chuyển tiếp (Inbetween)" };
    }
    if (cmd.includes("viền") || cmd.includes("outline") || cmd.includes("bo viền")) {
      let color = "#0a0a0f";
      if (cmd.includes("trắng")) color = "#ffffff";
      else if (cmd.includes("đỏ")) color = "#ef4444";
      else if (cmd.includes("vàng")) color = "#facc15";
      return { action: "outline", color, label: `Vẽ viền Outline 1px (${color})` };
    }

    return {
      action: "unknown",
      message: "Chưa nhận diện rõ lệnh. Hãy thử: 'Xóa nền tự động', 'Căn giữa bounding box', 'Tạo frame inbetween', hoặc 'Vẽ viền outline 1px'."
    };
  }

  return {
    getApiKey,
    saveApiKey,
    clearApiKey,
    removeBackground,
    alignByBoundingBox,
    generateInbetween,
    addPixelOutline,
    parseCommand
  };
})();
