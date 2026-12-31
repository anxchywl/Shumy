window.Sketch = (() => {
  const colors = ['#191f22', '#d84045', '#eaa829', '#30935d', '#3973be', '#8a55a2', '#fffdf4'];

  function paint(context, [color, width, x1, y1, x2, y2]) {
    context.strokeStyle = context.fillStyle = colors[color];
    context.lineWidth = width;
    context.lineCap = 'round';
    context.beginPath();
    if (x1 === x2 && y1 === y2) {
      context.arc(x1, y1, width / 2, 0, Math.PI * 2);
      context.fill();
    } else {
      context.moveTo(x1, y1);
      context.lineTo(x2, y2);
      context.stroke();
    }
  }

  // keeps the strokes of every drawing from one event stream, so any canvas can show it again
  const streams = new Map();
  function strokes(events) {
    if (!streams.has(events)) streams.set(events, keepStrokes(events));
    return streams.get(events);
  }

  function keepStrokes(events) {
    const sketches = new Map();
    const boards = new Set();

    function put(id, segments) {
      sketches.set(id, segments);
      for (const board of boards) if (board.id === id) board.repaint();
    }

    events.addEventListener('ink', event => {
      const { id, segments, reset, length } = JSON.parse(event.data);
      const known = sketches.get(id) ?? [];
      if (reset) put(id, segments);
      else if (length !== undefined) put(id, known.slice(0, length));
      else {
        sketches.set(id, known);
        for (const segment of segments) known.push(segment);
        for (const board of boards) if (board.id === id) segments.forEach(board.segment);
      }
    });

    return { boards, put, get: id => sketches.get(id) ?? [], clear: () => sketches.clear() };
  }

  function board(canvas, events) {
    const sketches = strokes(events);
    const context = canvas.getContext('2d');
    const self = {
      id: null,
      segment: segment => paint(context, segment),
      repaint() {
        context.clearRect(0, 0, canvas.width, canvas.height);
        sketches.get(self.id).forEach(self.segment);
      },
      select(id) {
        if (id === self.id) return;
        self.id = id;
        self.repaint();
      },
      close: () => sketches.boards.delete(self),
    };
    sketches.boards.add(self);
    return self;
  }

  function clock(element) {
    let end = 0;
    function tick() {
      const left = Math.max(0, Math.ceil((end - performance.now()) / 1000));
      const time = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
      if (element.textContent !== time) element.textContent = time;
      element.classList.toggle('urgent', left > 0 && left <= 10);
    }
    setInterval(tick, 200);
    return remaining => {
      end = performance.now() + remaining;
      tick();
    };
  }

  return { colors, strokes, board, clock };
})();
