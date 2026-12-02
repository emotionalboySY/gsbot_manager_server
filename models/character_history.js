const mongoose = require('mongoose');
// 레벨 기록은 사이트도 쓸 수 있는 캐릭터 데이터라 메이플링 메인 DB 에 둔다(models/main_db.js).
// 컬렉션 이름은 메인 DB 규칙(snake_case)에 맞춰 character_level_histories — 봇 DB 시절엔 characterhistories
const mainDb = require('./main_db');

const characterHistorySchema = new mongoose.Schema({
    characterName: {
        type: String,
        required: true,
        unique: true,
    },
    levHistory: [{
        lev: Number,
        date: Date,
    }],
    updatedDate: {
        type: Date,
        required: true,
    }
});

module.exports = mainDb.model('CharacterHistory', characterHistorySchema, 'character_level_histories');