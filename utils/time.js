function getDateStringForAPI(date) {
    let useDate = new Date(date);
    return `${useDate.getFullYear()}-${String(useDate.getMonth() + 1).padStart(2, '0')}-${String(useDate.getDate()).padStart(2, '0')}`;
}

function getKorDateString(date) {
    return `${date.getFullYear()}년 ${String(date.getMonth() + 1).padStart(2, '0')}월 ${String(date.getDate()).padStart(2, '0')}일`;
}

function getKorDateStringAndTime(dateString, typeNum) {
    const date = new Date(dateString);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');

    if (typeNum == 1) return `${year}년 ${month}월 ${day}일 ${hours}시 ${minutes}분`;
    else return `${year}-${month}-${day} ${hours}:${minutes}`;
}

function getNowDateTime() {
    let now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
}

function isSameDate(baseDate, comDate) {
    if (baseDate.getFullYear() == comDate.getFullYear() && baseDate.getMonth() == comDate.getMonth() && baseDate.getDate() == comDate.getDate()) {
        return true;
    } else return false;
}

// Nexon OpenAPI 호출용 날짜 문자열 반환
// 캐릭터 전일 데이터는 다음날 오전 2시부터 열린다(넥슨 스펙 character info.description).
// 그 전(0시~1시 59분)에는 전일을 물으면 OPENAPI00009 라 2일 전 날짜를 쓴다.
// 예전엔 0시대만 물러서서 매일 1시대에 /랭킹 등이 "데이터 준비 중" 으로 실패했다.
function getAPIDateString() {
    let date = new Date();
    console.log(date);
    if (date.getHours() < 2) {
        date.setDate(date.getDate() - 2);
    } else {
        date.setDate(date.getDate() - 1);
    }
    console.log(date);
    return getDateStringForAPI(date);
}

// 현재 Nexon OpenAPI 갱신 시간(0시~1시)인지 확인
function isAPIUpdateTime() {
    return new Date().getHours() === 0;
}

module.exports = {
    getDateStringForAPI,
    getKorDateString,
    getKorDateStringAndTime,
    getNowDateTime,
    isSameDate,
    getAPIDateString,
    isAPIUpdateTime
};