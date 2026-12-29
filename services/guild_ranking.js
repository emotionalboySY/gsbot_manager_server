/**
 * 길드 멤버 랭킹
 *
 * 넥슨의 길드원 목록(guild_member)은 사람이 아니라 캐릭터 목록이다. 2026-06-18 패치의
 * 계정 그룹으로 한 사람이 캐릭터를 6개까지 넣을 수 있어 정원 200명을 훌쩍 넘는다.
 * 사람 수는 guild_user_count 로 본다(공식 설명은 없고, 742개 길드에서 195 라 정원과 맞다).
 * 어느 캐릭터가 한 사람 것인지는 알 수 없다.
 *
 * 이름만 오므로 캐릭터마다 두 번(식별자 → 기본 정보) 더 물어야 한다. 예전에는 차례로
 * 물어 캐릭터가 742개인 길드에서 42초가 걸렸고(2026-12-29 실측), 봇은 10초에 끊으므로
 * 답을 받을 수 없었다. 하나만 실패해도 전체가 실패했다.
 */
const axios = require('axios');
const { sleep } = require('../utils');

require('dotenv').config();

const openAPIBaseUrl = "https://open.api.nexon.com/maplestory/v1";
const NEXON_TIMEOUT_MS = 3000;
const RETRY_AFTER_MS = 300;

// 서비스 단계 키의 한도는 초당 500건이다. 다른 명령의 몫을 남기려고 300건까지만 쓴다.
const CONCURRENCY = 15;
const CALL_SPACING_MS = 1000 / 300;

// 넥슨 데이터가 원래 평균 15분 늦게 반영되므로, 10분쯤 저장해도 크게 낡지 않는다.
const CACHE_MS = 10 * 60 * 1000;

let nextCallAt = 0;

/** 여러 길드를 동시에 조회해도 합쳐서 초당 상한을 넘지 않게 차례를 나눠 준다. */
function waitTurn() {
    const now = Date.now();
    const at = Math.max(now, nextCallAt);
    nextCallAt = at + CALL_SPACING_MS;
    return sleep(at - now);
}

/** 400 은 다시 물어도 같은 답이라 그대로 던지고, 시간 초과나 429·5xx 는 한 번 더 묻는다. */
async function nexonGet(path, params, retry = true) {
    await waitTurn();
    try {
        const response = await axios({
            method: 'get',
            url: openAPIBaseUrl + path,
            params,
            headers: {
                'accept': 'application/json',
                'x-nxopen-api-key': process.env.API_KEY
            },
            timeout: NEXON_TIMEOUT_MS
        });
        return response.data;
    } catch (e) {
        if (!retry || (e.response && e.response.status === 400)) throw e;
        await sleep(RETRY_AFTER_MS);
        return nexonGet(path, params, false);
    }
}

async function rankMembers(oguildId) {
    const guild = await nexonGet('/guild/basic', { oguild_id: oguildId });
    const names = guild.guild_member;

    // 몇 개만 안 되면 빼고 보여 준다. 그보다 많으면 넥슨 쪽 문제이므로 멈추고 알린다.
    const maxErrors = Math.max(5, names.length * 0.1);
    const members = [];
    let next = 0;
    let errors = 0;
    let lastError = null;

    async function work() {
        while (next < names.length && errors <= maxErrors) {
            const name = names[next++];
            try {
                const { ocid } = await nexonGet('/id', { character_name: name });
                const info = await nexonGet('/character/basic', { ocid });
                if (info.character_level == null) continue;
                members.push({ name, level: info.character_level, expRate: info.character_exp_rate });
            } catch (e) {
                errors++;
                lastError = e;
            }
        }
    }
    await Promise.all(Array.from({ length: CONCURRENCY }, work));

    if (errors > maxErrors || (members.length === 0 && lastError)) throw lastError;

    members.sort((a, b) => b.level - a.level || b.expRate - a.expRate || a.name.localeCompare(b.name));
    return { members, missing: names.length - members.length, userCount: guild.guild_user_count };
}

const lookups = new Map();   // oguild_id → 진행 중이거나 끝난 조회

/**
 * 레벨순으로 정렬한 길드 캐릭터, 조회하지 못해 빠진 캐릭터 수, 길드원(사람) 수.
 *
 * 같은 길드를 이미 조회하고 있으면 그 결과를 같이 기다린다. 폰의 봇은 1.5초에 끊고
 * 다시 요청하므로, 이렇게 하지 않으면 명령 한 번에 전체 조회가 두 번 돈다.
 */
function getGuildRanking(oguildId) {
    if (!lookups.has(oguildId)) {
        const lookup = rankMembers(oguildId);
        const forget = () => lookups.delete(oguildId);
        lookups.set(oguildId, lookup);
        lookup.then(() => setTimeout(forget, CACHE_MS).unref(), forget);
    }
    return lookups.get(oguildId);
}

module.exports = {
    getGuildRanking
};
