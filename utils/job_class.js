/**
 * 세부 직업 → 직업군. /랭킹 이 직업 랭킹을 물을 때 쓴다.
 *
 * routes/ranking.js 가 이 함수를 부르는데 정의는 index.js 에만 있고 export 도 안 돼
 * 있어서, 저장소 첫 커밋(2026-03-23)부터 /랭킹 이 매번 "determineClass is not defined"
 * 로 실패했다. 본문은 index.js 에 있던 것 그대로다.
 */
function determineClass(subclass) {
    let mainClassSoldier = ["검사", "파이터", "페이지", "스피어맨", "크루세이더", "나이트", "버서커", "히어로", "팔라딘", "다크나이트"];
    let mainClassWizard = ["매지션", "위자드(불,독)", "위자드(썬,콜)", "클레릭", "메이지(불,독)", "메이지(썬,콜)", "프리스트", "아크메이지(불,독)", "아크메이지(썬,콜)", "비숍"];
    let mainClassBow = ["아처", "헌터", "사수", "레인저", "저격수", "보우마스터", "신궁", "아처(패스파인더)", "에인션트아처", "체이서", "패스파인더"];
    let mainClassThief = ["로그", "어쌔신", "시프", "허밋", "시프마스터", "나이트로드", "섀도어", "세미듀어러", "듀어러", "듀얼마스터", "슬래셔", "듀얼블레이더"];
    let mainClassPirate = ["해적", "인파이터", "건슬링거", "캐논슈터", "버커니어", "발키리", "캐논블래스터", "바이퍼", "캡틴", "캐논마스터"];
    let mainClassKnight = ["노블레스", "소울마스터", "플레임위자드", "윈드브레이커", "나이트워커", "스트라이커", "미하일"];
    let mainClassResistance = ["시티즌", "배틀메이지", "와일드헌터", "메카닉", "데몬슬레이어", "데몬어벤져", "제논", "블래스터"];
    let mainClassCWJ = ["제로"];
    let mainClassFriends = ["키네시스"];

    let className = "";

    if(mainClassSoldier.includes(subclass)) {
        className = "전사";
    } else if(mainClassWizard.includes(subclass)) {
        className = "마법사";
    } else if(mainClassBow.includes(subclass)) {
        className = "궁수";
    } else if(mainClassThief.includes(subclass)) {
        className = "도적";
    } else if(mainClassPirate.includes(subclass)) {
        className = "해적";
    } else if(mainClassKnight.includes(subclass)) {
        className = "기사단";
    } else if(mainClassResistance.includes(subclass)) {
        className = "레지스탕스";
    } else if(mainClassCWJ.includes(subclass)) {
        className = "초월자";
    } else if(mainClassFriends.includes(subclass)) {
        className = "프렌즈 월드";
    } else {
        className = "전체 전직";
    }

    return className;
}

module.exports = {
    determineClass
};
