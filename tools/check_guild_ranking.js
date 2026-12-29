#!/usr/bin/env node
/**
 * check_guild_ranking.js — 길드 멤버 랭킹을 가짜 넥슨으로 확인한다 (약 20초)
 *
 *   node tools/check_guild_ranking.js
 */
const Module = require('module');
const http = require('http');

// ── 가짜 넥슨. 길드 이름이 곧 길드 id 다 ─────────────────────────────────────
const guilds = {};      // 이름 → { members, delay, fail(이름, 몇 번째 조회인지) }
let calls = [];         // { path, at }
let running = 0;
let peak = 0;
const tries = {};

function nexonError(status, name) {
    const e = new Error(`Request failed with status code ${status}`);
    e.isAxiosError = true;
    e.response = { status, data: { error: { name, message: name } } };
    return e;
}
async function fakeAxios({ url, params }) {
    const u = new URL(url);
    const q = Object.assign(Object.fromEntries(u.searchParams), params);
    const path = u.pathname.replace('/maplestory/v1', '');
    calls.push({ path, at: Date.now() });
    if (path === '/guild/id') {
        return { data: { oguild_id: guilds[q.guild_name] ? q.guild_name : null } };
    }
    if (path === '/guild/basic') {
        const { members, users } = guilds[q.oguild_id];
        return { data: { guild_member: members, guild_user_count: users } };
    }

    const name = q.character_name || q.ocid;
    const guild = guilds[name.split('_')[0]];
    peak = Math.max(peak, ++running);
    await new Promise((r) => setTimeout(r, guild.delay || 5));
    running--;
    if (path === '/id') return { data: { ocid: name } };
    tries[name] = (tries[name] || 0) + 1;
    const error = guild.fail && guild.fail(name, tries[name]);
    if (error) throw error;
    const n = Number(name.split('_')[1]);
    return { data: { character_level: n === 7 ? null : 200 + (n % 50), character_exp_rate: (n / 10).toFixed(3) } };
}
const realLoad = Module._load;
Module._load = function (request, ...rest) {
    return request === 'axios' ? fakeAxios : realLoad.call(this, request, ...rest);
};

const express = require('express');
const app = express();
app.use('/ranking', require('../routes/ranking.js'));
console.log = () => {};
const errors = [];
console.error = (line) => errors.push(String(line));

let failed = 0;
const say = (line) => process.stdout.write(line + '\n');
function check(name, ok, extra) {
    say(`${ok ? '  OK  ' : '  FAIL'} ${name}${extra ? ` (${extra})` : ''}`);
    if (!ok) failed++;
}
const names = (guild, count) => Array.from({ length: count }, (_, i) => `${guild}_${i + 100}`);
const memberCalls = () => calls.filter((c) => c.path === '/character/basic').length;

async function main() {
    const server = http.createServer(app).listen(0);
    const ask = async (guild, world = '베라') => {
        const started = Date.now();
        const res = await fetch(`http://127.0.0.1:${server.address().port}/ranking/guild/${encodeURIComponent(world)}/${encodeURIComponent(guild)}`);
        return Object.assign(await res.json(), { ms: Date.now() - started });
    };

    say('큰 길드에서 캐릭터 하나가 조회되지 않음');
    guilds.큰길드 = { members: names('큰길드', 742), users: 195, delay: 30, fail: (name) => name === '큰길드_300' && nexonError(400, 'OPENAPI00003') };
    const [big, same] = await Promise.all([ask('큰길드'), ask('큰길드')]);
    const lines = big.resultRaw.split('\n').filter((l) => /^\d+: /.test(l));
    const expected = names('큰길드', 742).filter((n) => n !== '큰길드_300').map((n) => ({ n, v: Number(n.split('_')[1]) }))
        .sort((a, b) => (b.v % 50) - (a.v % 50) || b.v - a.v).slice(0, 200)
        .map(({ n, v }, i) => `${i + 1}: ${n} - Lev.${200 + (v % 50)}(${(v / 10).toFixed(3)}%)`);
    check('8.5초 안에 답함', big.success && big.ms < 8500, `${big.ms}ms`);
    check('레벨, 경험치 순으로 상위 200개', JSON.stringify(lines) === JSON.stringify(expected), lines[0]);
    check('사람 수, 캐릭터 수, 빠진 수를 밝힘', big.resultRaw.split('\n')[1] === '길드원 195명, 캐릭터 741개 중 상위 200개' && big.resultRaw.includes('캐릭터 1개는 빠졌습니다'));
    check('동시에 온 같은 요청은 한 번만 조회', memberCalls() === 742 && same.resultRaw === big.resultRaw, `기본 정보 ${memberCalls()}건`);
    const at = calls.map((c) => c.at);
    const perSecond = Math.max(...at.map((t, i) => at.filter((x, j) => j >= i && x < t + 1000).length));
    check('넥슨 호출이 동시 15건, 초당 330건 이하', peak <= 15 && perSecond <= 330, `동시 ${peak}, 초당 ${perSecond}`);
    const again = await ask('큰길드');
    check('바로 다시 물으면 저장한 결과로 답함', memberCalls() === 742 && again.resultRaw === big.resultRaw, `${again.ms}ms`);

    say('작은 길드');
    guilds.소길드 = { members: ['소길드_1', '소길드_7', '소길드_3'], fail: (name, n) => name === '소길드_3' && n === 1 && nexonError(500, 'OPENAPI00001') };
    const small = await ask('소길드');
    check('일시 오류는 다시 물어 채우고, 레벨이 없는 캐릭터만 빠짐', small.resultRaw === '[베라-소길드길드 멤버랭킹]\n\n1: 소길드_3 - Lev.203(0.300%)\n2: 소길드_1 - Lev.201(0.100%)\n\n※ 넥슨에서 조회되지 않은 캐릭터 1개는 빠졌습니다.');

    say('넥슨이 모두 실패함');
    let broken = true;
    guilds.점검 = { members: names('점검', 200), fail: () => broken && nexonError(503, 'OPENAPI00011') };
    const down = await ask('점검');
    check('넥슨 오류를 안내하고 일찍 멈춤', down.success === false && down.resultRaw.includes('OPENAPI00011') && Object.keys(tries).filter((n) => n.startsWith('점검')).length < 60, `${down.ms}ms`);
    broken = false;
    check('실패는 저장하지 않아 다음에는 성공', (await ask('점검')).success === true);
    guilds.인원모름 = { members: names('인원모름', 201) };
    check('사람 수를 주지 않으면 캐릭터 수만', (await ask('인원모름')).resultRaw.split('\n')[1] === '캐릭터 201개 중 상위 200개');

    say('넥슨이 느림');
    guilds.느림 = { members: names('느림', 100), delay: 700 };
    const slow = await ask('느림');
    check('8.5초에 다시 입력하라고 안내', slow.success === false && slow.resultRaw.includes('잠시 후 다시') && slow.ms < 9000, `${slow.ms}ms`);
    const later = await ask('느림');
    check('다시 물으면 이어서 끝낸 결과로 답함', later.success === true && Object.entries(tries).filter(([n]) => n.startsWith('느림')).every(([, n]) => n === 1), `${later.ms}ms`);

    say('없는 이름');
    check('없는 월드', (await ask('큰길드', '없는월드')).resultRaw === '게임 내에 존재하지 않는 월드 이름입니다.');
    check('없는 길드', (await ask('없는길드')).resultRaw.startsWith('API 서버에서 길드 [없는길드]'));

    server.close();
    server.closeAllConnections();
    check('로그에 식별자나 키가 없음', errors.length > 0 && !errors.join().includes('ocid') && !errors.join().includes('nxopen'));
    say(failed === 0 ? '\n전부 통과' : `\n${failed}건 실패`);
    process.exit(failed === 0 ? 0 : 1);
}

main();
