const express = require('express');
const axios = require('axios');
const cheerio = require('cheerio');
const router = express.Router();
const {differenceInDays} = require("date-fns");
const mc = require('../utils/main_character.js');
const json = require('../utils/json.js');
const { describeError } = require('../utils/safe_error.js');
const { determineClass } = require('../utils/job_class.js');
const iden = require('../services/identification.js');
const { getGuildRanking } = require('../services/guild_ranking.js');
const { sleep } = require('../utils');
const time = require('../utils/time.js');

require('dotenv').config();

const openAPIBaseUrl = "https://open.api.nexon.com/maplestory/v1";

router.get("/character", async (req, res) => {

    const { characterName } = req.query;
    let dateString = time.getAPIDateString();

    console.log(`${time.getNowDateTime()} - 랭킹(${characterName})`);

    let ocid = await iden.getOcid(characterName);
    if (ocid == null) {
        console.log(`${characterName} doesn't exist`);

        res.status(200).json(json.noOcid(characterName));
    } else {
        console.log(`${characterName} exist`);
        let message = `[${characterName}의 랭킹 정보]\n\n`;
        try {
            let url = openAPIBaseUrl + "/character/basic";
            let config = {
                method: 'get',
                url: url + `?ocid=${ocid}&date=${dateString}`,
                headers: {
                    'accept': 'application/json',
                    'x-nxopen-api-key': process.env.API_KEY
                },
            };

            let response = await axios(config);

            let world_name = response.data.world_name;
            let class_name = response.data.character_class;
            let sub_class_name = determineClass(class_name);
            let job_string = "";
            if(sub_class_name == "전체 전직") {
                job_string = `${class_name}-${sub_class_name}`;
            } else {
                job_string = `${sub_class_name}-${class_name}`;
            }

            // 전체 랭킹
            url = openAPIBaseUrl + "/ranking/overall";
            config = {
                method: 'get',
                url: url + `?ocid=${ocid}&date=${dateString}`,
                headers: {
                    'accept': 'application/json',
                    'x-nxopen-api-key': process.env.API_KEY
                },
            };
            response = await axios(config);
            if(response.data.ranking.length === 0) {
                message += `종합 랭킹(전체): 정보 없음`;
            }
            else {
                let ranking_all = response.data.ranking[0].ranking;
                message += `종합 랭킹(전체): ${AddComma(ranking_all)}위`;
            }

            // 월드 랭킹
            config = {
                method: 'get',
                url: url + `?ocid=${ocid}&date=${dateString}&world_name=${encodeURIComponent(world_name)}`,
                headers: {
                    'accept': 'application/json',
                    'x-nxopen-api-key': process.env.API_KEY
                }
            }
            response = await axios(config);
            if(response.data.ranking.length === 0) {
                message += `\n종합 랭킹(월드): 정보 없음`;
            }
            else {
                let ranking_world = response.data.ranking[0].ranking;
                message += `\n종합 랭킹(월드): ${AddComma(ranking_world)}위`;
            }

            // 직업 전체 랭킹
            config = {
                method: 'get',
                url: url + `?ocid=${ocid}&date=${dateString}&class=${encodeURIComponent(job_string)}`,
                headers: {
                    'accept': 'application/json',
                    'x-nxopen-api-key': process.env.API_KEY
                }
            };
            response = await axios(config);
            if(response.data.ranking.length === 0) {
                message += `\n\n직업 랭킹(전체): 정보 없음`;
            }
            else {
                let ranking_class_all = response.data.ranking[0].ranking;
                message += `\n\n직업 랭킹(전체): ${AddComma(ranking_class_all)}위`;
            }

            // 직업 월드 랭킹
            config = {
                method: 'get',
                url: url + `?ocid=${ocid}&date=${dateString}&class=${encodeURIComponent(job_string)}&world_name=${encodeURIComponent(world_name)}`,
                headers: {
                    'accept': 'application/json',
                    'x-nxopen-api-key': process.env.API_KEY
                }
            };
            response = await axios(config);
            if(response.data.ranking.length === 0) {
                message += `\n직업 랭킹(월드): 정보 없음`;
            }
            else {
                let ranking_class_world = response.data.ranking[0].ranking;
                message += `\n직업 랭킹(월드): ${AddComma(ranking_class_world)}위`;
            }

            // 유니온 전체 랭킹
            url = openAPIBaseUrl + "/ranking/union";
            config = {
                method: 'get',
                url: url + `?ocid=${ocid}&date=${dateString}`,
                headers: {
                    'accept': 'application/json',
                    'x-nxopen-api-key': process.env.API_KEY
                }
            }
            response = await axios(config);
            if(response.data.ranking.length === 0) {
                message += `\n\n유니온 랭킹(전체): 정보 없음`;
            }
            else {
                // else 가 빠져 있어서 0건이면 ranking[0] 에서 TypeError 가 났다.
                let ranking_union_all = response.data.ranking[0].ranking;
                message += `\n\n유니온 랭킹(전체): ${AddComma(ranking_union_all)}위`;
            }

            // 유니온 월드 랭킹
            config = {
                method: 'get',
                url: url + `?ocid=${ocid}&date=${dateString}&world_name=${encodeURIComponent(world_name)}`,
                headers: {
                    'accept': 'application/json',
                    'x-nxopen-api-key': process.env.API_KEY
                }
            }
            response = await axios(config);
            if(response.data.ranking.length === 0) {
                message += `\n유니온 랭킹(월드): 정보 없음`;
            }
            else {
                let ranking_union_world = response.data.ranking[0].ranking;
                message += `\n유니온 랭킹(월드): ${AddComma(ranking_union_world)}위`;
            }

            // 업적 랭킹
            url = openAPIBaseUrl + "/ranking/achievement";
            config = {
                method: 'get',
                url: url + `?ocid=${ocid}&date=${dateString}`,
                headers: {
                    'accept': 'application/json',
                    'x-nxopen-api-key': process.env.API_KEY
                }
            }
            response = await axios(config);
            if(response.data.ranking.length === 0) {
                message += `\n\n업적 랭킹: 정보 없음`;
            }
            else {
                let ranking_trophy = response.data.ranking[0].ranking;
                message += `\n\n업적 랭킹: ${AddComma(ranking_trophy)}위`;
            }

            return res.status(200).json(json.success(message));
        } catch (e) {
            console.error(describeError(e));
            return res.status(200).json(json.nexonAPIError(e));
        }
    }
});

// 봇은 10초에 끊는다. 그 전에 답하고, 못 끝낸 조회는 뒤에서 마저 돌아 다음 요청 때 쓰인다.
const GUILD_ANSWER_WITHIN_MS = 8500;

// 캐릭터가 700개를 넘는 길드도 있다. 다 담으면 2만 자쯤 되어 여기까지만 보여 준다.
const GUILD_MEMBERS_SHOWN = 200;

router.get('/guild/:worldName/:guildName', async (req, res) => {
    const { worldName, guildName } = req.params;
    const answerBy = Date.now() + GUILD_ANSWER_WITHIN_MS;

    console.log(`${time.getNowDateTime()} - 길드멤버랭킹(${worldName}, ${guildName})`);

    const oguild_id = await iden.getOGuildId(worldName, guildName);
    if (oguild_id === 0) {
        console.log(`${worldName}은 존재하지 않는 월드 이름임`);
        return res.status(200).json(json.noWorldName(worldName));
    }
    // 넥슨은 없는 길드에 오류가 아니라 빈 id(null)를 준다
    if (oguild_id === 1 || !oguild_id) {
        console.log(`${guildName} 길드에 대한 id 가져오기 실패`);
        return res.status(200).json(json.noOGuildId(guildName));
    }

    try {
        const ranking = await Promise.race([getGuildRanking(oguild_id), sleep(Math.max(0, answerBy - Date.now()))]);
        if (!ranking) {
            return res.status(200).json(json.failure('길드원을 아직 조회하고 있습니다. 잠시 후 다시 입력해 주세요.'));
        }

        const { members, missing, userCount } = ranking;
        let message = `[${worldName}-${guildName}길드 멤버랭킹]\n`;
        if (members.length > GUILD_MEMBERS_SHOWN) {
            const users = userCount ? `길드원 ${userCount}명, ` : '';
            message += `${users}캐릭터 ${AddComma(members.length)}개 중 상위 ${GUILD_MEMBERS_SHOWN}개\n`;
        }
        members.slice(0, GUILD_MEMBERS_SHOWN).forEach((member, i) => {
            message += `\n${i + 1}: ${member.name} - Lev.${member.level}(${member.expRate}%)`;
        });
        if (missing > 0) {
            message += `\n\n※ 넥슨에서 조회되지 않은 캐릭터 ${missing}개는 빠졌습니다.`;
        }
        return res.status(200).json(json.success(message));
    } catch (e) {
        console.error(`길드 멤버 랭킹 조회 실패: ${describeError(e)}`);
        return res.status(200).json(json.nexonAPIError(e));
    }
});

function AddComma(data_value) {
    var txtNumber = '' + data_value; // 입력된 값을 문자열 변수에 저장합니다.

    if (isNaN(txtNumber) || txtNumber == '') {
        // 숫자 형태의 값이 정상적으로 입력되었는지 확인합니다.
        return;
    } else {
        var rxSplit = new RegExp('([0-9])([0-9][0-9][0-9][,.])'); // 정규식 형태 생성
        var arrNumber = txtNumber.split('.'); // 입력받은 숫자를 . 기준으로 나눔. (정수부와 소수부분으로 분리)
        arrNumber[0] += '.'; // 정수부 끝에 소수점 추가

        do {
            arrNumber[0] = arrNumber[0].replace(rxSplit, '$1,$2'); // 정수부에서 rxSplit 패턴과 일치하는 부분을 찾아 replace 처리
        } while (rxSplit.test(arrNumber[0])); // 정규식 패턴 rxSplit 가 정수부 내에 있는지 확인하고 있다면 true 반환. 루프 반복.

        if (arrNumber.length > 1) {
            // txtNumber를 마침표(.)로 분리한 부분이 2개 이상이라면 (즉 소수점 부분도 있다면)
            return arrNumber.join(''); // 배열을 그대로 합칩. (join 함수에 인자가 있으면 인자를 구분값으로 두고 합침)
        } else {
            // txtNumber 길이가 1이라면 정수부만 있다는 의미.
            return arrNumber[0].split('.')[0]; // 위에서 정수부 끝에 붙여준 마침표(.)를 그대로 제거함.
        }
    }
}

module.exports = router;