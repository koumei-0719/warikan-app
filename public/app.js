// APIへデータを送る共通処理
async function callApi(url, options) {
  if (options === undefined) {
    options = {};
  }

  options.headers = {
    "Content-Type": "application/json"
  };

  const response = await fetch(url, options);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message);
  }

  return data;
}

// エラーメッセージを表示する
function showMessage(id, message) {
  const messageArea = document.getElementById(id);

  if (messageArea) {
    messageArea.textContent = message;
    messageArea.className = "error";
  }
}

// 参加者名をブラウザに保存する
function saveParticipantNames(names) {
  localStorage.setItem("participantNames", JSON.stringify(names));
}

// 保存した参加者名を取得する
function getParticipantNames() {
  const data = localStorage.getItem("participantNames");

  if (data === null) {
    return [];
  }

  return JSON.parse(data);
}

// ログアウトする
async function logout() {
  try {
    await callApi("/api/logout", {
      method: "POST"
    });
  } catch (error) {
    // ログアウト時のエラーは何もしない
  }

  localStorage.removeItem("participantNames");
  location.href = "index.html";
}
