// 必要な機能を読み込む
const express = require("express");
const session = require("express-session");
const path = require("path");

const app = express();
const port = process.env.PORT || 3000;

// JSON形式のデータを受け取れるようにする
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ログイン状態を保存するための設定
app.use(
  session({
    secret: "warikan-app-secret",
    resave: false,
    saveUninitialized: false,
  }),
);

// publicフォルダのHTMLやCSSを表示する
app.use(express.static(path.join(__dirname, "public")));

// 今回はデータベースを使わず、変数にデータを保存する
let participants = [];
let calculationResult = null;

// ログインしているか確認する処理
function checkLogin(req, res, next) {
  if (req.session.userId) {
    next();
  } else {
    res.status(401).json({
      message: "ログインしていないため処理できません。",
    });
  }
}

// ログインAPI
app.post("/api/login", function (req, res) {
  const userId = req.body.userId;
  const password = req.body.password;

  // 課題用なのでログイン情報を固定している
  if (userId === "student" && password === "1234") {
    req.session.userId = userId;

    res.status(200).json({
      message: "ログイン成功",
      userName: userId,
    });
  } else {
    res.status(401).json({
      message: "ユーザーIDまたはパスワードが正しくありません。",
    });
  }
});

// 参加者登録API
app.post("/api/participants", checkLogin, function (req, res) {
  const names = req.body.participantNames;

  if (!Array.isArray(names) || names.length < 2) {
    return res.status(400).json({
      message: "参加者を2人以上入力してください。",
    });
  }

  for (let i = 0; i < names.length; i++) {
    if (String(names[i]).trim() === "") {
      return res.status(400).json({
        message: "参加者名に空欄があります。",
      });
    }
  }

  participants = [];

  for (let i = 0; i < names.length; i++) {
    participants.push({
      id: i + 1,
      name: String(names[i]).trim(),
      paid: 0,
    });
  }

  calculationResult = null;

  res.status(201).json({
    message: "参加者名を登録しました。",
    participants: participants,
  });
});

// 割り勘計算API
app.post("/api/calculate", checkLogin, function (req, res) {
  const totalAmount = Number(req.body.totalAmount);
  const payments = req.body.payments;

  if (participants.length === 0) {
    return res.status(400).json({
      message: "参加者が登録されていません。",
    });
  }

  if (!Number.isInteger(totalAmount) || totalAmount <= 0) {
    return res.status(400).json({
      message: "支払総額は1円以上の整数で入力してください。",
    });
  }

  if (!Array.isArray(payments) || payments.length !== participants.length) {
    return res.status(400).json({
      message: "支払額を全員分入力してください。",
    });
  }

  const paidList = [];
  let paidTotal = 0;

  for (let i = 0; i < payments.length; i++) {
    const paid = Number(payments[i]);

    if (!Number.isInteger(paid) || paid < 0) {
      return res.status(400).json({
        message: "支払額は0円以上の整数で入力してください。",
      });
    }

    paidList.push(paid);
    paidTotal = paidTotal + paid;
  }

  // 支払済み金額を入力した場合は、総額と同じか確認する
  if (paidTotal !== 0 && paidTotal !== totalAmount) {
    return res.status(400).json({
      message: "支払額の合計を0円または支払総額と同じにしてください。",
    });
  }

  const baseAmount = Math.floor(totalAmount / participants.length);
  const remainder = totalAmount % participants.length;
  const results = [];

  // 端数は先頭の参加者から1円ずつ多く負担する
  for (let i = 0; i < participants.length; i++) {
    let share = baseAmount;

    if (i < remainder) {
      share = share + 1;
    }

    const balance = paidList[i] - share;
    let status = "";

    if (paidTotal === 0) {
      status = share + "円負担";
    } else if (balance > 0) {
      status = balance + "円受け取る";
    } else if (balance < 0) {
      status = Math.abs(balance) + "円支払う";
    } else {
      status = "精算なし";
    }

    results.push({
      name: participants[i].name,
      paid: paidList[i],
      share: share,
      balance: balance,
      status: status,
    });
  }

  calculationResult = {
    totalAmount: totalAmount,
    participantCount: participants.length,
    paymentAmount: totalAmount / participants.length,
    participants: results,
  };

  res.status(200).json({
    message: "計算結果を返しました。",
    result: calculationResult,
  });
});

// 計算結果取得API
app.get("/api/result", checkLogin, function (req, res) {
  if (calculationResult === null) {
    return res.status(404).json({
      message: "計算結果が見つかりません。",
    });
  }

  res.status(200).json({
    message: "計算結果を取得しました。",
    result: calculationResult,
  });
});

// ログアウトAPI
app.post("/api/logout", checkLogin, function (req, res) {
  req.session.destroy(function () {
    participants = [];
    calculationResult = null;

    res.status(200).json({
      message: "ログアウトしました。",
    });
  });
});

// サーバー起動
app.listen(port, function () {
  console.log("割り勘計算アプリを起動しました。");
  console.log("http://localhost:" + port);
});
