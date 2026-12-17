/**
 * 로그에 남겨도 되는 에러 요약.
 *
 * axios 에러를 통째로 console.error 하면 config 가 같이 찍힌다. config.headers 에는
 * 넥슨 API 키(x-nxopen-api-key)가, config.url 에는 ocid 가 들어 있다. 응답 객체
 * (e.response)도 config 를 품고 있다. 넥슨 AI 에이전트 가이드는 키를 서버 밖으로
 * 내지 말고 식별자 원문을 로그에 남기지 말라고 한다
 * (https://openapi.nexon.com/ko/guide/ai-agent.md).
 *
 * axios 에러는 이름·코드·상태·넥슨 오류 코드·메시지만 남긴다. 메시지는
 * "timeout of 3000ms exceeded" 처럼 URL 을 담지 않는다. 그 밖의 에러(코드 버그)는
 * 고칠 때 필요한 스택을 그대로 남긴다.
 */
function describeError(e) {
    if (!e) return String(e);
    if (!e.isAxiosError) return e.stack || String(e);

    const parts = [e.name || 'AxiosError'];
    if (e.code) parts.push(e.code);
    if (e.response) {
        parts.push(`HTTP ${e.response.status}`);
        const nexonError = e.response.data && e.response.data.error;
        if (nexonError && nexonError.name) parts.push(`${nexonError.name}(${nexonError.message})`);
    }
    if (e.message) parts.push(e.message);
    return parts.join(' ');
}

/** 로그에 넣을 식별자(ocid 등). 가이드대로 앞 8자만 남긴다. */
function shortId(id) {
    return id ? `${String(id).slice(0, 8)}…` : String(id);
}

module.exports = {
    describeError,
    shortId
};
