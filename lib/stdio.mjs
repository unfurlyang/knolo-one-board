import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { once } from 'node:events';
import { executable, isolated } from './pack.mjs';

// Single-client, sequential stdio session. Use the published server, not a mock.
export async function session(dir, config, use) {
  const child = spawn(process.execPath, [executable('mcp','knolo-mcp'),'--config',config],
    {cwd:dir, env:isolated(dir), stdio:['pipe','pipe','pipe'], windowsHide:true});
  const closed = once(child,'close');
  const timer = setTimeout(() => child.kill(), 45000);
  const lines = createInterface({input:child.stdout})[Symbol.asyncIterator]();
  let serial = 0, diagnostic = '';
  child.stderr.setEncoding('utf8').on('data', text => { diagnostic = (diagnostic + text).slice(-1500); });
  child.stdin.on('error', err => { diagnostic += err.message; });

  function send(message) {
    child.stdin.write(JSON.stringify({jsonrpc:'2.0', ...message}) + '\n');
  }
  async function request(method, params) {
    const id = ++serial;
    send({id, method, params});
    for (;;) {
      const {done,value} = await lines.next();
      if (done) throw new Error('MCP exited during ' + method + ' ' + diagnostic);
      const response = JSON.parse(value);
      if (response.method && response.id == null) continue;
      if (response.id !== id || response.error) throw new Error(JSON.stringify(response));
      return response.result;
    }
  }
  try {
    await request('initialize', { protocolVersion:'2025-11-25', capabilities:{},
      clientInfo:{name:'one-board',version:'1.0.0'} });
    send({method:'notifications/initialized'});
    return await use(async (name,args) => {
      const result = await request('tools/call', {name, arguments:args});
      if (result.isError) throw new Error(JSON.stringify(result.content));
      return result.structuredContent ?? JSON.parse(result.content[0].text);
    });
  } finally {
    child.stdin.end();
    const [code] = await closed;
    clearTimeout(timer);
    if (code !== 0) throw new Error('MCP failed to close cleanly ' + diagnostic);
  }
}
