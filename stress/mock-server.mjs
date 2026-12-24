// BE giả để chạy stress test độc lập (--mock). Mọi GET trả danh sách rỗng.
// latency: độ trễ mỗi request (ms). capacity: số request xử lý cùng lúc, vượt quá thì xếp hàng.
import { createServer } from 'node:http';

export async function startMock({ latency = 30, capacity = 50 } = {}) {
  let busy = 0;
  const queue = [];

  function handle(res) {
    busy++;
    setTimeout(() => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end('{"items":[]}');
      busy--;
      if (queue.length) handle(queue.shift());
    }, latency);
  }

  const server = createServer((req, res) => (busy < capacity ? handle(res) : queue.push(res)));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

  return {
    url: `http://127.0.0.1:${server.address().port}`,
    close: () => {
      server.closeAllConnections();
      server.close();
    },
  };
}
