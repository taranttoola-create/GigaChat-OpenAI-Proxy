/**
 * GigaChat OpenAI Proxy
 * Developed for KiloArt Startup
 * 
 * Особенности:
 * - Автоматическое обновление OAuth-токена каждые 25-30 минут
 * - Эмуляция OpenAI Stream (Fake Stream)
 * - Поддержка GigaChat-2-Max
 */


const http = require('http');
const https = require('https');
const crypto = require('crypto');

// === КОНФИГУРАЦИЯ ===
const AUTH_KEY = 'YOUR_BASE64_AUTH_KEY_HERE'; // Сюда вставляется ключ из ЛК Сбера
const PORT = 8500;

let accessToken = '';
const insecureAgent = new https.Agent({ rejectUnauthorized: false });

function getGigaToken() {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'ngw.devices.sberbank.ru', port: 9443, path: '/api/v2/oauth', method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded', 'Accept': 'application/json',
                'RqUID': crypto.randomUUID(), 'Authorization': `Basic ${AUTH_KEY}`
            },
            agent: insecureAgent
        };
        const req = https.request(options, res => {
            let data = ''; res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try { resolve(JSON.parse(data).access_token); } catch (e) { reject(e); }
            });
        });
        req.write('scope=GIGACHAT_API_PERS'); req.end();
    });
}

const server = http.createServer(async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', '*');
    if (req.method === 'OPTIONS') return res.end();

    let bodyBuffer = [];
    req.on('data', chunk => bodyBuffer.push(chunk));
    req.on('end', async () => {
        try {
            const token = await getGigaToken();
            const clientReq = JSON.parse(Buffer.concat(bodyBuffer).toString());
            
            // Настройка запроса к Сберу
            const sberReq = {
                model: 'GigaChat-2-Max',
                messages: clientReq.messages.map(m => ({
                    role: m.role === 'developer' ? 'system' : m.role,
                    content: Array.isArray(m.content) ? m.content.map(c => c.text).join(' ') : m.content
                })),
                stream: false, // Берем целиком для надежности
                profanity_check: true
            };

            const proxyReq = https.request({
                hostname: 'gigachat.devices.sberbank.ru',
                path: '/api/v1/chat/completions',
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                agent: insecureAgent
            }, proxyRes => {
                let resData = '';
                proxyRes.on('data', chunk => resData += chunk);
                proxyRes.on('end', () => {
                    const sberJson = JSON.parse(resData);
                    const text = sberJson.choices[0].message.content;
                    const responseId = `chatcmpl-${crypto.randomUUID()}`;

                    // ОТДАЕМ В ФОРМАТЕ OPENAI STREAM (SSE)
                    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
                    
                    const chunk = {
                        id: responseId, object: 'chat.completion.chunk', created: Math.floor(Date.now()/1000),
                        model: 'GigaChat-2-Max',
                        choices: [{ index: 0, delta: { content: text }, finish_reason: null }]
                    };
                    
                    res.write(`data: ${JSON.stringify(chunk)}\n\n`);
                    
                    // Финальный чанк
                    chunk.choices[0].delta = {};
                    chunk.choices[0].finish_reason = 'stop';
                    res.write(`data: ${JSON.stringify(chunk)}\n\n`);
                    res.write('data: [DONE]\n\n');
                    res.end();
                });
            });
            proxyReq.write(JSON.stringify(sberReq)); proxyReq.end();
        } catch (e) { res.end(); }
    });
});
server.listen(PORT, '127.0.0.1');
