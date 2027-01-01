// 숨은 브라우저를 띄워 화면을 직접 눌러 보는 도구. 임시 프로필을 쓰고 끝나면 지운다
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import WebSocket from 'ws';
const EXE = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome'].find(existsSync);
export interface Page { js: <T = any>(code: string) => Promise<T>; shot: (file: string) => Promise<void>; go: (url: string) => Promise<void>; size: (w: number, h: number) => Promise<void>; drag: (a: string, b: string) => Promise<void>; tap: (x: number, y: number, times?: number) => Promise<void>; key: (key: string, code?: number) => Promise<void>; errors: string[] }
export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export async function browser(): Promise<{ page: () => Promise<Page>; close: () => Promise<void> }> {
  if (!EXE) throw new Error('Chrome이나 Edge가 없습니다'); const dir = mkdtempSync(join(tmpdir(), 'tl-')), port = 9300 + Math.floor(Math.random() * 500);
  const proc = spawn(EXE, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-features=CalculateNativeWinOcclusion', 'about:blank'], { stdio: 'ignore' });
  for (let i = 0; ; i++) try { await fetch(`http://127.0.0.1:${port}/json/version`); break; } catch (e) { if (i > 50) throw e; await sleep(200); }
  const socks: WebSocket[] = [];
  const page = async (): Promise<Page> => {
    const t = (await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json()) as { webSocketDebuggerUrl: string }, ws = new WebSocket(t.webSocketDebuggerUrl); socks.push(ws); await new Promise((r) => ws.once('open', r));
    let n = 0; const wait = new Map<number, [(v: any) => void, (e: Error) => void]>(), errors: string[] = [];
    ws.on('message', (d) => { const m = JSON.parse(String(d)); if (m.id === 1e9) return; if (m.id) { const w = wait.get(m.id)!; wait.delete(m.id); if (m.error) w[1](new Error(m.error.message)); else w[0](m.result); } else if (JSON.stringify(m.params ?? '').includes('RegisterClientLocalizationsError')) return; /* 크롬이 스스로 내는 메시지. 우리 코드에는 없다 */ else if (m.method === 'Page.javascriptDialogOpening') ws.send(JSON.stringify({ id: 1e9, method: 'Page.handleJavaScriptDialog', params: { accept: true } })); /* 나갈지 묻는 창은 나가기로 답한다 */ else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text); else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a: any) => a.value ?? a.description).join(' ')); });
    const cmd = (method: string, params: object = {}) => new Promise<any>((ok, no) => { wait.set(++n, [ok, no]); ws.send(JSON.stringify({ id: n, method, params })); });
    await cmd('Runtime.enable'); await cmd('Page.enable'); await cmd('Emulation.setFocusEmulationEnabled', { enabled: true }); const size = async (w: number, h: number) => { await cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 }); }; await size(1440, 860);
    const js = async (code: string) => { const r = await cmd('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
    const mid = (sel: string) => js(`(()=>{const q=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return [q.x+q.width/2,q.y+q.height/2]})()`);
    return { js, size, errors, tap: async (x, y, times = 1) => { for (let i = 1; i <= times; i++) for (const type of ['mousePressed', 'mouseReleased']) await cmd('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mousePressed' ? 1 : 0, clickCount: i }); },
      key: async (key, code = key.length === 1 ? key.toUpperCase().charCodeAt(0) : ({ Enter: 13, Tab: 9, Escape: 27 } as Record<string, number>)[key] ?? 0) => { const text = key === 'Enter' ? '\r' : key.length === 1 ? key : undefined; await cmd('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', key, code: key === ' ' ? 'Space' : key, windowsVirtualKeyCode: code, text }); await cmd('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key === ' ' ? 'Space' : key, windowsVirtualKeyCode: code }); }, go: async (url) => { await cmd('Page.navigate', { url }); await sleep(1200); }, shot: async (file) => writeFileSync(file, Buffer.from((await cmd('Page.captureScreenshot', { format: 'png' })).data, 'base64')),
      drag: async (a, b) => { const [x, y] = await mid(a), [u, v] = await mid(b), ev = (type: string, px: number, py: number, buttons = 1) => cmd('Input.dispatchMouseEvent', { type, x: px, y: py, button: 'left', buttons, clickCount: 1 }); await ev('mousePressed', x, y); for (let i = 1; i <= 8; i++) await ev('mouseMoved', x + ((u - x) * i) / 8, y + ((v - y) * i) / 8); await ev('mouseReleased', u, v, 0); } };
  };
  return { page, close: async () => { socks.forEach((s) => s.close()); proc.kill(); await sleep(600); try { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch { /* 잠긴 파일은 임시 폴더에 남는다 */ } } };
}
